// ============================================================================
//  analytics.cpp  ─  Async MPSC queue + single-thread batch flusher
//
//  This file is a COMPLETE REWRITE of the original which called
//  std::thread([log](){}).detach() per request.
//
//  ARCHITECTURE
//  ─────────────────────────────────────────────────────────────────────────
//  Multiple Producer Single Consumer (MPSC):
//    Producers : every httplib worker thread via emit_analytics_log()
//    Consumer  : ONE background worker thread (worker_fn)
//
//  Queue implementation:
//    std::queue<AnalyticsLog> protected by std::mutex + std::condition_variable
//    Bounded by MAX_QUEUE_DEPTH to prevent unbounded RAM use if Supabase is slow.
//
//  Flush triggers (whichever comes first):
//    1. BATCH_SIZE entries accumulated  → flush immediately
//    2. FLUSH_INTERVAL_MS milliseconds  → flush whatever is in queue
//    3. stop_analytics_worker() called  → drain entirely before returning
//
//  Redis flush (flush_redis):
//    Appends BATCH_SIZE XADD commands to pipeline WITHOUT reading replies.
//    Then reads all replies in one pass.
//    = ONE network round-trip for 100 stream entries instead of 100 round-trips.
//    Uses redis_xadd() from redis_helper.h.
//
//  Supabase flush (flush_supabase):
//    Builds a JSON ARRAY of up to BATCH_SIZE rows.
//    POSTs to /rest/v1/gateway_logs with Prefer: return=minimal.
//    = ONE HTTP request for 100 DB rows instead of 100 HTTP requests.
//    thread_local SSLClient → ONE persistent TCP connection from worker thread.
// ============================================================================
#include "analytics.h"
#include "config.h"
#include "gateway_config.h"
#include "redis_helper.h"
#include <httplib.h>
#include <iostream>
#include <thread>
#include <mutex>
#include <condition_variable>
#include <queue>
#include <vector>
#include <atomic>
#include <chrono>

// ─── Tuning constants ─────────────────────────────────────────────────────────
static constexpr int BATCH_SIZE        = 100;     // entries per flush
static constexpr int MAX_QUEUE_DEPTH   = 50'000;  // drop threshold
static constexpr int FLUSH_INTERVAL_MS = 500;     // max ms between flushes

// ─── Queue internals ──────────────────────────────────────────────────────────
static std::queue<AnalyticsLog>  q_;
static std::mutex                q_mu_;
static std::condition_variable   q_cv_;
static std::atomic<bool>         running_{false};
static std::atomic<uint64_t>     drops_{0};
static std::thread               worker_;

// ─── Build Supabase bulk-insert body ──────────────────────────────────────────
static std::string build_bulk_body(const std::vector<AnalyticsLog>& batch) {
    std::string out = "[";
    bool first = true;
    for (const auto& log : batch) {
        std::string cfg, gateway_id;
        if (l1_cache.get(log.token_id, cfg))
            gateway_id = extract_safe_json_string(cfg, "gateway_id");
        if (gateway_id.empty()) continue;   // token evicted — skip orphan row

        std::string dlp_action = "ignore", dlp_policy;
        if      (log.dlp_status.rfind("BLOCKED_", 0) == 0) {
            dlp_action = "block";
            dlp_policy = log.dlp_status.substr(8);
        } else if (log.dlp_status.rfind("FLAGGED_", 0) == 0) {
            dlp_action = "flag";
            dlp_policy = log.dlp_status.substr(8);
        }

        if (!first) out += ',';
        first = false;
        out += "{"
               "\"gateway_id\":\""            + gateway_id                        + "\","
               "\"request_id\":\""            + log.req_id                        + "\","
               "\"provider\":\""              + log.provider                      + "\","
               "\"model\":\""                 + log.model                         + "\","
               "\"duration_ms\":"             + std::to_string(log.duration_ms)   + ","
               "\"status_code\":"             + std::to_string(log.status_code)   + ","
               "\"cache_status\":\""          + log.cache_status                  + "\","
               "\"tokens_prompt\":"           + std::to_string(log.prompt_tokens) + ","
               "\"tokens_completion\":"       + std::to_string(log.completion_tokens) + ","
               "\"dlp_action\":\""            + dlp_action                        + "\","
               "\"dlp_policy_triggered\":\""  + dlp_policy                        + "\""
               "}";
    }
    out += "]";
    return out;
}

// ─── Supabase bulk flush ───────────────────────────────────────────────────────
static void flush_supabase(const std::vector<AnalyticsLog>& batch) {
    if (batch.empty() || SUPABASE_URL.empty() || SUPABASE_KEY.empty()) return;

    std::string body = build_bulk_body(batch);
    if (body == "[]") return;

    thread_local httplib::SSLClient sb(SUPABASE_URL);
    sb.set_keep_alive(true);
    sb.set_connection_timeout(5);
    sb.set_read_timeout(10);

    try {
        auto res = sb.Post(
            "/rest/v1/gateway_logs",
            httplib::Headers{
                {"apikey",        SUPABASE_KEY},
                {"Authorization", "Bearer " + SUPABASE_KEY},
                {"Content-Type",  "application/json"},
                {"Prefer",        "return=minimal"}
            },
            body, "application/json");

        if (!res || res->status >= 400) {
            std::cerr << "[ANALYTICS] Supabase bulk POST failed ("
                      << batch.size() << " rows): "
                      << (res ? std::to_string(res->status) : "network error") << "\n";
        }
    } catch (const std::exception& ex) {
        std::cerr << "[ANALYTICS] Supabase exception: " << ex.what() << "\n";
    }
}

// ─── Redis pipelined XADD flush ───────────────────────────────────────────────
static void flush_redis(const std::vector<AnalyticsLog>& batch) {
    if (batch.empty()) return;

    // Use RAII connection pool instead of thread_local
    PooledRedis c;
    if (!c) return;

    static const std::string STREAM = "gateway_analytics_stream";

    for (const auto& log : batch) {
        std::vector<std::pair<std::string, std::string>> fields = {
            {"req_id",            log.req_id},
            {"token_id",          log.token_id},
            {"provider",          log.provider},
            {"model",             log.model},
            {"duration_ms",       std::to_string(log.duration_ms)},
            {"status_code",       std::to_string(log.status_code)},
            {"cache_status",      log.cache_status},
            {"prompt_tokens",     std::to_string(log.prompt_tokens)},
            {"completion_tokens", std::to_string(log.completion_tokens)},
            {"dlp_status",        log.dlp_status},
        };
        if (log.collect_logs) {
            fields.push_back({"prompt",   log.user_prompt});
            fields.push_back({"response", log.assistant_response});
        }
        redis_xadd(c, STREAM, fields);
    }
}

// ─── Background worker function ───────────────────────────────────────────────
static void worker_fn() {
    std::cout << "[ANALYTICS] Worker started — "
              << "batch=" << BATCH_SIZE
              << "  maxQ=" << MAX_QUEUE_DEPTH
              << "  flush=" << FLUSH_INTERVAL_MS << "ms\n";

    std::vector<AnalyticsLog> batch;
    batch.reserve(BATCH_SIZE);

    while (true) {
        // ── 1. Wait for entries or flush interval or shutdown ─────────────────
        {
            std::unique_lock<std::mutex> lk(q_mu_);
            q_cv_.wait_for(lk, std::chrono::milliseconds(FLUSH_INTERVAL_MS),
                []{ return !q_.empty() || !running_.load(); });

            // ── 2. Drain up to BATCH_SIZE entries into local batch ────────────
            while (!q_.empty() && (int)batch.size() < BATCH_SIZE) {
                batch.push_back(std::move(q_.front()));
                q_.pop();
            }
        }

        // ── 3. Flush if we have anything ──────────────────────────────────────
        if (!batch.empty()) {
            flush_redis(batch);
            flush_supabase(batch);
            batch.clear();
        }

        // ── 4. Exit only after queue is completely drained ────────────────────
        if (!running_.load()) {
            std::lock_guard<std::mutex> lk(q_mu_);
            if (q_.empty()) break;
        }
    }

    std::cout << "[ANALYTICS] Worker stopped. Total drops=" << drops_.load() << "\n";
}

// ─── Public API ───────────────────────────────────────────────────────────────
void start_analytics_worker() {
    running_ = true;
    worker_  = std::thread(worker_fn);
}

void stop_analytics_worker() {
    running_ = false;
    q_cv_.notify_all();
    if (worker_.joinable()) worker_.join();
}

void emit_analytics_log(const AnalyticsLog& log) {
    {
        std::lock_guard<std::mutex> lk(q_mu_);
        if ((int)q_.size() >= MAX_QUEUE_DEPTH) {
            uint64_t n = ++drops_;
            if (n % 1000 == 1)
                std::cerr << "[ANALYTICS] Queue full — dropped "
                          << n << " total entries\n";
            return;
        }
        q_.push(log);
    }
    q_cv_.notify_one();
}