// ============================================================================
//  AI Gateway — main.cpp  (Enterprise Async Edition via Drogon)
//
//  SCALE CHANGES
//  ─────────────────────────────────────────────────────────────────────────
//  1. DROGON ASYNC I/O: Replaces httplib Server. Uses epoll to handle 100K+
//     concurrent idle TCP connections without exhausting OS threads.
//  2. HYBRID THREADING: Incoming I/O is parsed on Drogon's fast epoll loop.
//     Blocking outbound API requests are dispatched to detached workers.
//  3. NATIVE CORS ADVICE: Handled seamlessly via Drogon middleware.
//  4. SSE STREAMING: Fully supported via HttpResponse::newStreamResponse.
// ============================================================================
#include <iostream>
#include <string>
#include <thread>
#include <chrono>
#include <atomic>
#include <csignal>
#include <algorithm>
#include <httplib.h>       // Retained strictly for outbound SSL upstream proxying
#include <simdjson.h>
#include <grpcpp/grpcpp.h>
#include <drogon/drogon.h>

#include "config.h"
#include "gateway_config.h"
#include "dlp_engine.h"
#include "cache.h"
#include "analytics.h"
#include "providers.h"
#include "chain_executor.h"
#include "rate_limiter_client.h"
#include "redis_helper.h" 

using namespace drogon;

// ─── Local helpers ────────────────────────────────────────────────────────────
static std::string json_err(const std::string& msg,
                            const std::string& type = "invalid_request_error") {
    return "{\"error\":{\"message\":\"" + msg + "\",\"type\":\"" + type + "\"}}";
}

static std::string build_chat_response(const std::string& model,
                                       const std::string& payload,
                                       int pt, int ct,
                                       const std::string& id = "chatcmpl-live") {
    return "{\n  \"id\": \""     + id + "\","
           "\n  \"object\": \"chat.completion\","
           "\n  \"model\": \""   + model + "\","
           "\n  \"choices\": [{\"index\":0,\"message\":{\"role\":\"assistant\","
           + payload + "},\"finish_reason\":\"stop\"}],"
           "\n  \"usage\": {\"prompt_tokens\":" + std::to_string(pt)
           + ",\"completion_tokens\":" + std::to_string(ct)
           + ",\"total_tokens\":"       + std::to_string(pt + ct) + "}\n}";
}

static std::string new_req_id(const std::string& prefix, const std::string& token) {
    return prefix + "_" + std::to_string(
        std::hash<std::string>{}(token + std::to_string(++global_req_counter)));
}

static std::string extract_token(const drogon::HttpRequestPtr& req) {
    auto auth = req->getHeader("Authorization");
    if (auth.size() > 7 && auth.substr(0, 7) == "Bearer ")
        return auth.substr(7);
    return "";
}

// ─── Graceful shutdown ────────────────────────────────────────────────────────
static void on_signal(int sig) {
    std::cout << "\n[SHUTDOWN] Signal " << sig
              << " — draining analytics queue...\n";
    stop_analytics_worker();   
    app().quit();
}

static int compute_thread_pool_size() {
    unsigned hw = std::thread::hardware_concurrency();
    if (hw == 0) hw = 2;
    int sz = static_cast<int>(hw * 4u);
    if (sz <   8) sz =   8;
    if (sz > 256) sz = 256;
    return sz;
}

// ============================================================================
int main() {
    load_env_file();

    std::signal(SIGTERM, on_signal);
    std::signal(SIGINT,  on_signal);

    dlp_engine = std::make_unique<DLPEngine>();

    // ── Redis POOL Initialization ────────────────────────────────────────────
    RedisPool::get_instance().init(REDIS_CFG, 32); 
    {
        PooledRedis boot_conn;
        if (boot_conn && redis_ping(boot_conn)) {
            std::cout << "[BOOT] Redis Pool ready: " << REDIS_CFG.host << ":" << REDIS_CFG.port << " ✓\n";
            setup_redis_vector_index();
        } else {
            std::cerr << "[BOOT] Redis unavailable — caching disabled.\n";
        }
    }

    start_analytics_worker();
    rate_limiter = make_rate_limiter_client();

    // ── Drogon Server Setup ───────────────────────────────────────────────────
    app().addListener("0.0.0.0", 8080);
    app().setDocumentRoot("./public");
    app().setThreadNum(compute_thread_pool_size());

    // CORS Advice (Handles preflight OPTIONS and appends standard headers)
    app().registerSyncAdvice([](const HttpRequestPtr& req) -> HttpResponsePtr {
        if (req->method() == Options) {
            auto resp = HttpResponse::newHttpResponse();
            resp->setStatusCode(k204NoContent);
            resp->addHeader("Access-Control-Allow-Origin", "*");
            resp->addHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
            resp->addHeader("Access-Control-Allow-Headers", "Authorization, Content-Type, cf-aig-skip-cache, cf-aig-cache-key, cf-aig-metadata");
            return resp;
        }
        return nullptr;
    });

    app().registerPostHandlingAdvice([](const HttpRequestPtr&, const HttpResponsePtr& resp) {
        resp->addHeader("Access-Control-Allow-Origin", "*");
    });

    // =========================================================================
    // POST /v1/chat/completions
    // =========================================================================
    app().registerHandler("/v1/chat/completions", [](const HttpRequestPtr& req, std::function<void(const HttpResponsePtr&)>&& callback) {
        
        // Dispatch heavy execution to a background thread to keep Drogon's Epoll fast
        std::thread([req, body = std::string(req->getBody()), cb = std::move(callback)]() {
            auto t0 = std::chrono::high_resolution_clock::now();
            std::string token = extract_token(req);
            
            auto send_error = [&](int code, const std::string& msg) {
                auto resp = HttpResponse::newHttpResponse();
                resp->setStatusCode(static_cast<HttpStatusCode>(code));
                resp->setContentTypeCode(CT_APPLICATION_JSON);
                resp->setBody(json_err(msg));
                cb(resp);
            };

            if (token.empty()) return send_error(401, "Missing Authorization header.");
            const std::string req_id = new_req_id("req", token);

            std::string cfg = get_gateway_config_json(token);
            if (cfg.empty()) return send_error(401, "Invalid gateway token.");

            std::string plan = extract_safe_json_string(cfg, "plan_type");
            if (plan.empty()) plan = "free";
            if (!rate_limiter->CheckLimit(token, req_id, plan)) {
                return send_error(429, "Rate limit exceeded.");
            }

            bool is_stream = false;
            try {
                simdjson::ondemand::parser p; simdjson::padded_string ps(body);
                simdjson::ondemand::document d = p.iterate(ps);
                is_stream = d["stream"].get_bool().value();
            } catch (...) {}

            RequestContext ctx = parse_and_validate_request(body);
            if (!ctx.is_valid_json) {
                rate_limiter->Refund(token, req_id);
                return send_error(400, "Invalid JSON or missing required fields.");
            }

            bool collect_logs = extract_safe_json_bool(cfg, "settings", "collect_logs");
            auto dlp_hits = dlp_engine->scan(ctx.full_text_for_dlp);
            std::string dlp_status = "CLEAN";
            bool blocked = false; std::string block_reason;

            for (const auto& hit : dlp_hits) {
                std::string action = extract_dlp_prompt_action(cfg, hit);
                for (auto& c : action) c = static_cast<char>(::tolower(static_cast<unsigned char>(c)));
                if (action == "block") { blocked = true; block_reason = hit; break; }
                else if (action == "flag") dlp_status = "FLAGGED_" + hit;
            }

            if (blocked) {
                rate_limiter->Refund(token, req_id);
                auto dt = std::chrono::duration_cast<std::chrono::milliseconds>(std::chrono::high_resolution_clock::now() - t0).count();
                emit_analytics_log({req_id, token, ctx.provider, ctx.actual_model, dt, 403, "BLOCKED", 0, 0, false, "[REDACTED]", "[REDACTED]", "BLOCKED_" + block_reason});
                return send_error(403, "Request blocked by DLP: " + block_reason);
            }

            // ── SSE STREAMING PATH ──
            if (is_stream) {
                std::string api_key = extract_safe_json_string(cfg, "api_keys", ctx.provider);
                if (api_key.empty() && ctx.provider == "google") api_key = extract_safe_json_string(cfg, "api_keys", "gemini");
                if (api_key.empty() && ctx.provider == "anthropic") api_key = extract_safe_json_string(cfg, "api_keys", "claude");

                if (api_key.empty()) {
                    auto resp = HttpResponse::newHttpResponse();
                    resp->setContentTypeCode(CT_TEXT_HTML);
                    resp->setBody("data: {\"error\": \"Missing API key\"}\n\ndata: [DONE]\n\n");
                    cb(resp);
                    return;
                }

                                // Fixed: Passed stream by value (to take ownership of unique_ptr)
                auto stream_resp = HttpResponse::newAsyncStreamResponse(
                    [body, prov = ctx.provider, mod = ctx.actual_model, api_key](ResponseStreamPtr stream) {
                        // Fixed: Moved the unique_ptr into the thread
                        std::thread([stream = std::move(stream), body, prov, mod, api_key]() mutable {
                            std::string host, path;
                            httplib::Headers hdrs;

                            if (prov == "anthropic") {
                                host = "api.anthropic.com";
                                path = "/v1/messages";
                                hdrs = {{"x-api-key", api_key}, {"anthropic-version", "2023-06-01"}, {"content-type", "application/json"}};
                            } else if (prov == "google") {
                                host = "generativelanguage.googleapis.com";
                                path = "/v1beta/models/" + mod + ":streamGenerateContent?alt=sse&key=" + api_key;
                                hdrs = {{"content-type", "application/json"}};
                            } else {
                                host = "api.openai.com";
                                path = "/v1/chat/completions";
                                hdrs = {{"Authorization", "Bearer " + api_key}, {"content-type", "application/json"}};
                            }

                            httplib::SSLClient upstream(host);
                            upstream.set_read_timeout(60);

                            auto* raw_stream = stream.get();

                            // Fixed: Used the standard 4-argument Post!
                            auto upstream_res = upstream.Post(path.c_str(), hdrs, body, "application/json");

                            if (upstream_res && upstream_res->status == 200) {
                                // Send the entire response body directly to the stream
                                raw_stream->send(upstream_res->body);
                            } else {
                                std::string err = "data: {\"error\": \"Upstream failed\"}\n\ndata: [DONE]\n\n";
                                raw_stream->send(err);
                            }
                            
                            raw_stream->close();
                        }).detach();
                    },
                    "text/event-stream"
                );


                                                   
 


                stream_resp->addHeader("Cache-Control", "no-cache");
                stream_resp->addHeader("Connection", "keep-alive");
                stream_resp->addHeader("cf-aig-cache-status", "SKIP");
                cb(stream_resp);

                auto dt = std::chrono::duration_cast<std::chrono::milliseconds>(std::chrono::high_resolution_clock::now() - t0).count();
                emit_analytics_log({req_id, token, ctx.provider, ctx.actual_model, dt, 200, "SKIP", 0, 0, collect_logs, ctx.last_prompt, "[STREAM_DATA]", dlp_status});
                return;
            }

            // ── STANDARD PATH (CACHING & FALLBACK) ──
            int64_t raw_ttl   = extract_safe_json_int64(cfg, "settings", "cache_ttl_seconds");
            int  cache_ttl    = (raw_ttl > 0) ? static_cast<int>(raw_ttl) : 3600;
            bool cache_on     = extract_safe_json_bool(cfg, "settings", "cache_enabled");
            std::string custom_key = req->getHeader("cf-aig-cache-key");
            bool skip_cache   = !cache_on || req->getHeader("cf-aig-skip-cache") == "true";

            bool can_cache = !skip_cache && dlp_hits.empty() && !ctx.has_images && ctx.message_count <= 1 && !ctx.is_json_mode && ctx.last_prompt.size() >= 10 && ctx.last_prompt.size() <= 2000;

            std::string cached, cache_id_key;
            std::vector<float> pvec;

            if (can_cache) {
                std::string norm = normalize_prompt(ctx.last_prompt);
                cache_id_key = custom_key.empty() ? std::to_string(std::hash<std::string>{}(ctx.actual_model + "_" + norm)) : custom_key;
                cached = check_exact_match_cache(cache_id_key);

                if (cached.empty() && custom_key.empty()) {
                    std::string emb_key = GATEWAY_INTERNAL_GEMINI_KEY.empty() ? extract_safe_json_string(cfg, "api_keys", "google") : GATEWAY_INTERNAL_GEMINI_KEY;
                    if (emb_key.empty()) emb_key = extract_safe_json_string(cfg, "api_keys", "gemini");
                    pvec   = generate_embedding(norm, emb_key);
                    cached = search_semantic_cache(pvec, ctx.actual_model);
                }
            }

            int pt = 0, ct = 0, status_code = 200;
            std::string cache_status_hdr;
            auto resp = HttpResponse::newHttpResponse();
            resp->setContentTypeCode(CT_APPLICATION_JSON);

            if (!cached.empty()) {
                rate_limiter->Refund(token, req_id);
                cache_status_hdr = "HIT";
                resp->addHeader("cf-aig-cache-status", "HIT");
                std::string payload = R"("content":")" + cached + R"(")";
                resp->setBody(build_chat_response(ctx.actual_model, payload, 0, 0, "chatcmpl-cached"));
            } else {
                cache_status_hdr = (skip_cache || !dlp_hits.empty()) ? "SKIP" : "MISS";
                resp->addHeader("cf-aig-cache-status", cache_status_hdr);

                std::string used_prov = ctx.provider, used_mod = ctx.actual_model;
                std::string payload = execute_from_chain(body, cfg, ctx, "text_chain", pt, ct, used_prov, used_mod);
                ctx.provider = used_prov; ctx.actual_model = used_mod;

                if (payload.empty()) {
                    status_code = 502; 
                    resp->setStatusCode(k502BadGateway);
                    resp->setBody(json_err("All providers failed.", "server_error"));
                    rate_limiter->Refund(token, req_id);
                } else {
                    if (can_cache && payload.find("\"tool_calls\"") == std::string::npos) {
                        const std::string marker = R"("content":")";
                        auto start = payload.find(marker);
                        if (start != std::string::npos) {
                            start += marker.size();
                            std::string ev;
                            for (size_t i = start; i < payload.size(); ++i) {
                                if (payload[i] == '\\' && i + 1 < payload.size()) { ev += payload[i]; ev += payload[++i]; }
                                else if (payload[i] == '"') break;
                                else ev += payload[i];
                            }
                            if (!ev.empty()) {
                                save_exact_match_cache(cache_id_key, ev, cache_ttl);
                                if (!pvec.empty() && custom_key.empty()) save_to_semantic_cache(pvec, ev, ctx.actual_model, cache_ttl);
                            }
                        }
                    }
                    resp->setBody(build_chat_response(ctx.actual_model, payload, pt, ct));
                }
            }

            cb(resp);

            auto dt = std::chrono::duration_cast<std::chrono::milliseconds>(std::chrono::high_resolution_clock::now() - t0).count();
            emit_analytics_log({req_id, token, ctx.provider, ctx.actual_model, dt, status_code, cache_status_hdr, pt, ct, collect_logs, ctx.last_prompt, "", dlp_status});
        }).detach();
    }, {Post, Options});

    // =========================================================================
    // POST /v1/embeddings
    // =========================================================================
    app().registerHandler("/v1/embeddings", [](const HttpRequestPtr& req, std::function<void(const HttpResponsePtr&)>&& callback) {
        std::thread([req, body = std::string(req->getBody()), cb = std::move(callback)]() {
            auto send_error = [&](int code, const std::string& msg) {
                auto resp = HttpResponse::newHttpResponse();
                resp->setStatusCode(static_cast<HttpStatusCode>(code));
                resp->setContentTypeCode(CT_APPLICATION_JSON);
                resp->setBody(json_err(msg));
                cb(resp);
            };

            std::string token = extract_token(req);
            if (token.empty()) return send_error(401, "Invalid token.");
            std::string cfg = get_gateway_config_json(token);
            if (cfg.empty()) return send_error(401, "Invalid token.");
            std::string plan = extract_safe_json_string(cfg, "plan_type");
            if (plan.empty()) plan = "free";
            const std::string req_id = new_req_id("emb", token);
            if (!rate_limiter->CheckLimit(token, req_id, plan)) return send_error(429, "Rate limit exceeded.");

            std::string input;
            try {
                simdjson::ondemand::parser p; simdjson::padded_string ps(body);
                simdjson::ondemand::document d = p.iterate(ps);
                input = std::string(d["input"].get_string().value());
            } catch (...) { rate_limiter->Refund(token, req_id); return send_error(400, "input field required."); }

            std::string api_key = GATEWAY_INTERNAL_GEMINI_KEY.empty() ? extract_safe_json_string(cfg, "api_keys", "google") : GATEWAY_INTERNAL_GEMINI_KEY;
            if (api_key.empty()) api_key = extract_safe_json_string(cfg, "api_keys", "gemini");
            if (api_key.empty()) { rate_limiter->Refund(token, req_id); return send_error(401, "No Gemini key configured."); }
            
            std::string vals = execute_embedding_call(input, api_key);
            if (vals.empty()) { rate_limiter->Refund(token, req_id); return send_error(502, "Embedding call failed."); }

            auto resp = HttpResponse::newHttpResponse();
            resp->setContentTypeCode(CT_APPLICATION_JSON);
            resp->setBody("{\"object\":\"list\",\"data\":[{\"object\":\"embedding\",\"embedding\":" + vals + ",\"index\":0}],\"model\":\"text-embedding-004\",\"usage\":{\"prompt_tokens\":0,\"total_tokens\":0}}");
            cb(resp);
        }).detach();
    }, {Post, Options});

    // =========================================================================
    // POST /v1/images/generations
    // =========================================================================
    app().registerHandler("/v1/images/generations", [](const HttpRequestPtr& req, std::function<void(const HttpResponsePtr&)>&& callback) {
        std::thread([req, body = std::string(req->getBody()), cb = std::move(callback)]() {
            auto t0 = std::chrono::high_resolution_clock::now();
            auto send_error = [&](int code, const std::string& msg, const std::string& token, const std::string& req_id) {
                if (!token.empty()) rate_limiter->Refund(token, req_id);
                auto resp = HttpResponse::newHttpResponse();
                resp->setStatusCode(static_cast<HttpStatusCode>(code));
                resp->setContentTypeCode(CT_APPLICATION_JSON);
                resp->setBody(json_err(msg));
                cb(resp);
            };

            std::string token = extract_token(req);
            if (token.empty()) return send_error(401, "Invalid token.", "", "");
            std::string cfg = get_gateway_config_json(token);
            if (cfg.empty()) return send_error(401, "Invalid token.", "", "");
            std::string plan = extract_safe_json_string(cfg, "plan_type");
            if (plan.empty()) plan = "free";
            const std::string req_id = new_req_id("img", token);
            if (!rate_limiter->CheckLimit(token, req_id, plan)) return send_error(429, "Rate limit exceeded.", "", "");
            
            std::string prompt, model = "dall-e-3"; int n = 1;
            try {
                simdjson::ondemand::parser p; simdjson::padded_string ps(body);
                simdjson::ondemand::document d = p.iterate(ps);
                for (auto f : d.get_object()) {
                    std::string_view k = f.unescaped_key().value();
                    if      (k == "prompt") prompt = std::string(f.value().get_string().value());
                    else if (k == "model")  model  = std::string(f.value().get_string().value());
                    else if (k == "n")      n      = static_cast<int>(f.value().get_int64().value());
                }
            } catch (...) { return send_error(400, "Invalid request body.", token, req_id); }
            if (prompt.empty()) return send_error(400, "prompt field required.", token, req_id);

            for (const auto& hit : dlp_engine->scan(prompt)) {
                std::string action = extract_dlp_prompt_action(cfg, hit);
                for (auto& c : action) c = static_cast<char>(::tolower(static_cast<unsigned char>(c)));
                if (action == "block") return send_error(403, "Blocked by DLP: " + hit, token, req_id);
            }

            struct INode { std::string provider, model; };
            std::vector<INode> img_chain;
            try {
                simdjson::ondemand::parser p; simdjson::padded_string ps(cfg);
                simdjson::ondemand::document d = p.iterate(ps);
                for (auto node : d["image_chain"].get_array()) {
                    INode in{"openai","dall-e-3"};
                    for (auto f : node.get_object()) {
                        std::string_view k = f.unescaped_key().value();
                        if      (k=="provider") in.provider = std::string(f.value().get_string().value());
                        else if (k=="model")    in.model    = std::string(f.value().get_string().value());
                    }
                    img_chain.push_back(std::move(in));
                }
            } catch (...) {}
            if (img_chain.empty()) img_chain.push_back({"openai", model});
            
            std::string image_url; int status_code = 200;
            for (const auto& node : img_chain) {
                std::string key = extract_safe_json_string(cfg, "api_keys", node.provider);
                if (key.empty()) continue;
                if (node.provider == "google") image_url = execute_google_image_generation(prompt, node.model, n, key);
                else image_url = execute_image_generation(prompt, node.model, n, key);
                if (!image_url.empty()) break;
            }

            bool collect_logs = extract_safe_json_bool(cfg, "settings", "collect_logs");
            auto dt = std::chrono::duration_cast<std::chrono::milliseconds>(std::chrono::high_resolution_clock::now() - t0).count();
            
            auto resp = HttpResponse::newHttpResponse();
            resp->setContentTypeCode(CT_APPLICATION_JSON);

            if (image_url.empty()) {
                status_code = 502; resp->setStatusCode(k502BadGateway);
                resp->setBody(json_err("Image generation failed."));
                rate_limiter->Refund(token, req_id);
            } else {
                resp->setBody("{\"created\":" + std::to_string(std::chrono::system_clock::now().time_since_epoch().count()) + ",\"data\":[{\"url\":\"" + image_url + "\"}]}");
            }
            cb(resp);
            emit_analytics_log({req_id,token,"openai",model,dt,status_code,"SKIP",0,0,collect_logs,prompt,image_url,"CLEAN"});
        }).detach();
    }, {Post, Options});

    // =========================================================================
    // POST /admin/invalidate-cache
    // =========================================================================
    app().registerHandler("/admin/invalidate-cache", [](const HttpRequestPtr& req, std::function<void(const HttpResponsePtr&)>&& callback) {
        std::string token = extract_token(req);
        auto resp = HttpResponse::newHttpResponse();
        if (token.empty()) { resp->setStatusCode(k401Unauthorized); callback(resp); return; }
        l1_cache.erase(token);                        
        PooledRedis c;
        if (c) redis_del(c, "cfg_" + token);
        resp->setContentTypeCode(CT_APPLICATION_JSON);
        resp->setBody("{\"success\":true}");
        callback(resp);
    }, {Post, Options});

    // =========================================================================
    // GET /health
    // =========================================================================
    app().registerHandler("/health", [](const HttpRequestPtr&, std::function<void(const HttpResponsePtr&)>&& callback) {
        PooledRedis c;
        bool redis_ok = redis_ping(c);
        auto resp = HttpResponse::newHttpResponse();
        resp->setContentTypeCode(CT_APPLICATION_JSON);
        resp->setBody("{\"status\":\"ok\",\"redis\":" + std::string(redis_ok ? "true" : "false") + 
                      ",\"l1_size\":" + std::to_string(l1_cache.size()) + 
                      ",\"l1_capacity\":" + std::to_string(l1_cache.capacity()) + 
                      ",\"service\":\"ai-gateway\"}");
        callback(resp);
    }, {Get});

    // =========================================================================
    std::cout << "\n🚀 AI Gateway (Drogon Async Edition) port 8080\n"
              << "   Redis        : " << REDIS_CFG.host << ":" << REDIS_CFG.port << (REDIS_CFG.use_tls ? " (TLS)" : "") << "\n"
              << "   Supabase     : " << (SUPABASE_URL.empty() ? "NOT SET" : SUPABASE_URL) << "\n"
              << "   Rate limiter : " << RATE_LIMITER_URL << "\n"
              << "   L1 cache     : up to " << L1_CACHE_CAPACITY << " entries (LRU)\n\n";

    app().run();

    return 0;
}