#include "cache.h"
#include "config.h"
#include "gateway_config.h"   // escape_json
#include <hiredis/hiredis.h>
#include <hiredis/hiredis_ssl.h>
#include <httplib.h>
#include <simdjson.h>
#include <iostream>
#include <algorithm>
#include <cctype>
#include <cstring>
#include "redis_helper.h" // Ensures PooledRedis is available

// ─── Helpers ──────────────────────────────────────────────────────────────────
std::string vector_to_blob(const std::vector<float>& vec) {
    return std::string(reinterpret_cast<const char*>(vec.data()),
                       vec.size() * sizeof(float));
}

std::string normalize_prompt(std::string text) {
    if (text.empty()) return text;
    std::transform(text.begin(), text.end(), text.begin(), ::tolower);
    text.erase(std::remove_if(text.begin(), text.end(), ::ispunct), text.end());
    return text;
}

// ─── Redis vector index setup ─────────────────────────────────────────────────
void setup_redis_vector_index() {
    PooledRedis c; // Use RAII connection pool
    if (!c) return;
    const char* cmd =
        "FT.CREATE semantic_idx ON HASH PREFIX 1 semcache: "
        "SCHEMA prompt_vec VECTOR FLAT 6 TYPE FLOAT32 DIM 768 "
        "DISTANCE_METRIC COSINE llm_response TEXT model_name TAG";
    redisReply* r = (redisReply*)redisCommand(c, cmd);
    if (r) freeReplyObject(r);
    // Silently ignore — index probably already exists
}

// ─── Exact-match cache ────────────────────────────────────────────────────────
std::string check_exact_match_cache(const std::string& key) {
    if (key.empty()) return "";
    PooledRedis c; // Use RAII connection pool
    if (!c) return "";
    std::string full = "exact:" + key;
    redisReply* r = (redisReply*)redisCommand(c, "GET %s", full.c_str());
    std::string val;
    if (r && r->type == REDIS_REPLY_STRING) {
        val = std::string(r->str, r->len);
        std::cout << "⚡ [CACHE HIT] Exact match: " << key.substr(0, 12) << "...\n";
    }
    if (r) freeReplyObject(r);
    return val;
}

void save_exact_match_cache(const std::string& key,
                            const std::string& response_escaped,
                            int ttl) {
    if (key.empty() || response_escaped.empty()) return;
    PooledRedis c; // Use RAII connection pool
    if (!c) return;
    std::string full = "exact:" + key;
    redisReply* r = (redisReply*)redisCommand(c, "SETEX %s %d %b",
        full.c_str(), ttl,
        response_escaped.data(), response_escaped.size());
    if (r) freeReplyObject(r);
    std::cout << "💾 [CACHE SAVE] exact TTL=" << ttl << "s\n";
}

// ─── Embedding generation (Gemini) ───────────────────────────────────────────
std::vector<float> generate_embedding(const std::string& text,
                                      const std::string& api_key) {
    if (api_key.empty() || text.empty()) return {};
    std::cout << "🧬 [EMBED] Vectorising prompt...\n";

    thread_local httplib::SSLClient client("generativelanguage.googleapis.com");
    client.set_connection_timeout(5);
    client.set_read_timeout(8);

    std::string payload =
        R"({"model":"models/gemini-embedding-001","content":{"parts":[{"text":")"
        + escape_json(text)
        + R"("}]},"outputDimensionality":768})";

    auto res = client.Post(
        ("/v1beta/models/gemini-embedding-001:embedContent?key=" + api_key).c_str(),
        payload, "application/json");

    if (!res || res->status != 200) {
        std::cerr << "[EMBED] Failed: " << (res ? std::to_string(res->status) : "net") << "\n";
        return {};
    }

    std::vector<float> vec;
    try {
        simdjson::ondemand::parser p;
        simdjson::padded_string ps(res->body);
        simdjson::ondemand::document doc = p.iterate(ps);
        for (double v : doc["embedding"]["values"].get_array())
            vec.push_back(static_cast<float>(v));
    } catch (...) {}
    return vec;
}

// ─── Semantic (vector) cache ──────────────────────────────────────────────────
std::string search_semantic_cache(const std::vector<float>& qvec,
                                  const std::string& model) {
    if (qvec.size() != 768) return "";
    PooledRedis c; // Use RAII connection pool
    if (!c) return "";

    std::string blob = vector_to_blob(qvec);

    // FT.SEARCH with KNN
    const char* query = "*=>[KNN 1 @prompt_vec $qb AS score]";
    
    redisReply* r = (redisReply*)redisCommand(c,
        "FT.SEARCH semantic_idx %s PARAMS 2 qb %b RETURN 3 score llm_response model_name DIALECT 2",
        query, blob.data(), blob.size());

    if (!r || r->type != REDIS_REPLY_ARRAY || r->elements < 3) {
        if (r) freeReplyObject(r);
        return "";
    }

    // Response: [count, key, [field, val, field, val, ...], ...]
    redisReply* fields = r->element[2];
    float       score  = 1.0f;
    std::string cached, cached_model;

    if (fields && fields->type == REDIS_REPLY_ARRAY) {
        for (size_t i = 0; i + 1 < fields->elements; i += 2) {
            std::string fn = fields->element[i]->str;
            std::string fv = fields->element[i+1]->str;
            if (fn == "score")        score        = std::stof(fv);
            if (fn == "llm_response") cached       = fv;
            if (fn == "model_name")   cached_model = fv;
        }
    }
    freeReplyObject(r);

    if (score < 0.12f && !cached.empty() && cached_model == model) {
        std::cout << "🎯 [CACHE HIT] Semantic score=" << score << "\n";
        return cached;
    }
    return "";
}

void save_to_semantic_cache(const std::vector<float>& pvec,
                            const std::string& response_escaped,
                            const std::string& model,
                            int ttl) {
    if (pvec.empty() || response_escaped.empty()) return;
    PooledRedis c; // Use RAII connection pool
    if (!c) return;

    std::string key = "semcache:" + std::to_string(
        std::hash<std::string>{}(response_escaped + model));
    std::string blob = vector_to_blob(pvec);

    // HSET key prompt_vec <blob> llm_response <text> model_name <model>
    redisReply* r = (redisReply*)redisCommand(c,
        "HSET %s prompt_vec %b llm_response %b model_name %b",
        key.c_str(),
        blob.data(),                blob.size(),
        response_escaped.data(),    response_escaped.size(),
        model.data(),               model.size());
    if (r) freeReplyObject(r);

    // Set TTL
    redisReply* r2 = (redisReply*)redisCommand(c, "EXPIRE %s %d", key.c_str(), ttl);
    if (r2) freeReplyObject(r2);

    std::cout << "💾 [CACHE SAVE] semantic vector stored.\n";
}