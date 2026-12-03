// ============================================================================
//  gateway_config.cpp  ─  L1 LRU → L2 Redis → L3 Supabase  (scale edition)
//
//  CHANGES FROM ORIGINAL:
//  ─ All std::shared_lock / std::unique_lock on l1_mutex REMOVED
//  ─ l1_cache.find() / l1_cache[token] = REPLACED with .get() / .put()
//  ─ LRUCache is self-locking (internal std::mutex) — no external mutex needed
//  ─ No other logic changes — the 3-tier miss path is inherently rare
//    (at most once per 60 seconds per unique gateway token)
// ============================================================================
#include "gateway_config.h"
#include "config.h"
#include <httplib.h>
#include <simdjson.h>
#include <iostream>
#include <cstdio>

// ─── escape_json ─────────────────────────────────────────────────────────────
std::string escape_json(const std::string& s) {
    std::string r;
    r.reserve(s.size() + 16);
    for (unsigned char c : s) {
        switch (c) {
            case '"':  r += "\\\""; break;
            case '\\': r += "\\\\"; break;
            case '\n': r += "\\n";  break;
            case '\r': r += "\\r";  break;
            case '\t': r += "\\t";  break;
            default:
                if (c < 0x20) {
                    char buf[8];
                    snprintf(buf, sizeof(buf), "\\u%04x", c);
                    r += buf;
                } else {
                    r += static_cast<char>(c);
                }
        }
    }
    return r;
}

// ─── Safe JSON extractors ─────────────────────────────────────────────────────
// These never throw and return safe defaults on any error.
// Kept identical to original — only l1_cache access pattern changed.

std::string extract_safe_json_string(const std::string& json,
                                     const std::string& key1,
                                     const std::string& key2) {
    if (json.empty()) return "";
    try {
        simdjson::ondemand::parser p;
        simdjson::padded_string ps(json);
        simdjson::ondemand::document d = p.iterate(ps);
        for (auto field : d.get_object()) {
            if (field.unescaped_key().value() != key1) continue;
            if (key2.empty()) {
                auto val = field.value();
                if (val.type() == simdjson::ondemand::json_type::string)
                    return std::string(val.get_string().value());
                return "";
            }
            for (auto sub : field.value().get_object()) {
                if (sub.unescaped_key().value() != key2) continue;
                auto val = sub.value();
                if (val.type() == simdjson::ondemand::json_type::string)
                    return std::string(val.get_string().value());
                return "";
            }
            return "";
        }
    } catch (...) {}
    return "";
}

bool extract_safe_json_bool(const std::string& json,
                            const std::string& key1,
                            const std::string& key2) {
    if (json.empty()) return true;
    try {
        simdjson::ondemand::parser p;
        simdjson::padded_string ps(json);
        simdjson::ondemand::document d = p.iterate(ps);
        for (auto field : d.get_object()) {
            if (field.unescaped_key().value() != key1) continue;
            for (auto sub : field.value().get_object()) {
                if (sub.unescaped_key().value() != key2) continue;
                return sub.value().get_bool().value();
            }
        }
    } catch (...) {}
    return true;
}

int64_t extract_safe_json_int64(const std::string& json,
                                const std::string& key1,
                                const std::string& key2) {
    if (json.empty()) return -1;
    try {
        simdjson::ondemand::parser p;
        simdjson::padded_string ps(json);
        simdjson::ondemand::document d = p.iterate(ps);
        for (auto field : d.get_object()) {
            if (field.unescaped_key().value() != key1) continue;
            for (auto sub : field.value().get_object()) {
                if (sub.unescaped_key().value() != key2) continue;
                return sub.value().get_int64().value();
            }
        }
    } catch (...) {}
    return -1;
}

std::string extract_dlp_prompt_action(const std::string& json,
                                      const std::string& category) {
    if (json.empty()) return "ignore";
    try {
        simdjson::ondemand::parser p;
        simdjson::padded_string ps(json);
        simdjson::ondemand::document d = p.iterate(ps);
        for (auto field : d.get_object()) {
            if (field.unescaped_key().value() != "dlp_rules") continue;
            for (auto cat : field.value().get_object()) {
                if (cat.unescaped_key().value() != category) continue;
                for (auto act : cat.value().get_object()) {
                    if (act.unescaped_key().value() == "prompt")
                        return std::string(act.value().get_string().value());
                }
            }
        }
    } catch (...) {}
    return "ignore";
}

// ─── Supabase origin fetch ────────────────────────────────────────────────────
// This is the SLOW PATH — runs at most once per 60 s per unique token.
// After this, the config lives in L1 (instant) and L2 Redis (< 2 ms).
// thread_local client: each httplib worker reuses ONE persistent connection.
static std::string fetch_from_supabase(const std::string& token) {
    if (SUPABASE_URL.empty() || SUPABASE_KEY.empty()) return "";

    thread_local httplib::SSLClient sb(SUPABASE_URL);
    sb.set_keep_alive(true);
    sb.set_connection_timeout(5);
    sb.set_read_timeout(10);

    httplib::Headers hdrs = {
        {"apikey",        SUPABASE_KEY},
        {"Authorization", "Bearer " + SUPABASE_KEY}
    };

    // ── 1. Gateway row ──────────────────────────────────────────────────────
    auto res = sb.Get(
        ("/rest/v1/gateways?gateway_token=eq." + token + "&select=*").c_str(), hdrs);
    if (!res || res->status != 200) return "";

    std::string gateway_id, cfg;
    try {
        simdjson::ondemand::parser p;
        simdjson::padded_string ps(res->body);
        simdjson::ondemand::document doc = p.iterate(ps);
        auto rows = doc.get_array();
        if (rows.count_elements() == 0) return "";

        auto row             = rows.at(0);
        gateway_id           = std::string(row["id"].get_string().value());
        std::string api_raw  = std::string(row["api_keys"].raw_json().value());
        bool cache_en        = row["cache_enabled"].get_bool().value_unsafe();
        int64_t cache_ttl    = row["cache_ttl_seconds"].get_int64().value_unsafe();
        bool collect_logs    = row["collect_logs"].get_bool().value_unsafe();
        std::string plan     = std::string(row["plan_type"].get_string().value_unsafe());

        cfg = "{\"api_keys\":"    + api_raw
            + ",\"settings\":{"
                "\"cache_enabled\":"     + (cache_en     ? "true" : "false")
            + ",\"cache_ttl_seconds\":"  + std::to_string(cache_ttl)
            + ",\"collect_logs\":"       + (collect_logs ? "true" : "false")
            + "}"
            + ",\"plan_type\":\""  + plan       + "\""
            + ",\"gateway_id\":\"" + gateway_id + "\""
            + ",\"dlp_rules\":{}"
            + ",\"text_chain\":[]"
            + ",\"image_chain\":[]}";
    } catch (...) { return ""; }

    // ── 2. DLP policies ────────────────────────────────────────────────────
    auto dlp = sb.Get(
        ("/rest/v1/gateway_dlp_policies?gateway_id=eq."
         + gateway_id + "&is_enabled=eq.true&select=*").c_str(), hdrs);
    if (dlp && dlp->status == 200) {
        try {
            simdjson::ondemand::parser p;
            simdjson::padded_string ps(dlp->body);
            simdjson::ondemand::document doc = p.iterate(ps);
            std::string rules = "{";
            bool first = true;
            for (auto pol : doc.get_array()) {
                std::string cat, pa, ra;
                for (auto f : pol.get_object()) {
                    std::string_view k = f.unescaped_key().value();
                    if      (k == "category")        cat = std::string(f.value().get_string().value());
                    else if (k == "prompt_action")   pa  = std::string(f.value().get_string().value());
                    else if (k == "response_action") ra  = std::string(f.value().get_string().value());
                }
                if (!cat.empty()) {
                    if (!first) rules += ',';
                    rules += "\"" + cat + "\":{\"prompt\":\"" + pa
                           + "\",\"response\":\"" + ra + "\"}";
                    first = false;
                }
            }
            rules += "}";
            auto pos = cfg.find("\"dlp_rules\":{}");
            if (pos != std::string::npos) cfg.replace(pos, 14, "\"dlp_rules\":" + rules);
        } catch (...) {}
    }

    // ── 3. Fallback chains ─────────────────────────────────────────────────
    auto ch = sb.Get(
        ("/rest/v1/gateway_fallback_chains?gateway_id=eq."
         + gateway_id + "&is_active=eq.true&select=*").c_str(), hdrs);
    if (ch && ch->status == 200) {
        try {
            simdjson::ondemand::parser p;
            simdjson::padded_string ps(ch->body);
            simdjson::ondemand::document doc = p.iterate(ps);
            std::string tc = "[]", ic = "[]";
            for (auto row : doc.get_array()) {
                std::string mod, raw;
                for (auto f : row.get_object()) {
                    std::string_view k = f.unescaped_key().value();
                    if      (k == "modality")     mod = std::string(f.value().get_string().value());
                    else if (k == "chain_config") raw = std::string(f.value().raw_json().value());
                }
                if (mod == "text"  && !raw.empty()) tc = raw;
                if (mod == "image" && !raw.empty()) ic = raw;
            }
            auto tp = cfg.find("\"text_chain\":[]");
            if (tp != std::string::npos) cfg.replace(tp,  15, "\"text_chain\":"  + tc);
            auto ip = cfg.find("\"image_chain\":[]");
            if (ip != std::string::npos) cfg.replace(ip, 16, "\"image_chain\":" + ic);
        } catch (...) {}
    }

    return cfg;
}

// ─── Public: 3-tier cache resolution ─────────────────────────────────────────
std::string get_gateway_config_json(const std::string& token) {
    // ── L1: LRU in-process 
    {
        std::string cached;
        if (l1_cache.get(token, cached)) return cached;
    }

    // ── L2: Redis Pool (NEW RAII SYNTAX) ────────────────────────────────────
    {
        PooledRedis c; // Grabs connection from pool, releases on destruction automatically
        if (c) {
            std::string val = redis_get(c, "cfg_" + token);
            if (!val.empty()) {
                l1_cache.put(token, val);
                return val;
            }
        }
    }

    // ── L3: Supabase ────────────────────────────────────────────────────────
    std::string cfg = fetch_from_supabase(token);
    if (!cfg.empty()) {
        l1_cache.put(token, cfg);
        PooledRedis c; // Grabs connection again
        if (c) redis_setex(c, "cfg_" + token, 60, cfg);
    }
    return cfg;
}
