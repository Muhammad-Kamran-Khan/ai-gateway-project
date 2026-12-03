#pragma once
// ============================================================================
//  analytics.h  ─  Async analytics: non-blocking emit + batch worker
//
//  SCALE PROBLEM WITH ORIGINAL:
//    emit_analytics_log() called std::thread([log](){...}).detach()
//    → One NEW OS thread spawned per request.
//    → At 10,000 req/s = 10,000 live threads.
//    → Each thread = ~8 MB default stack → 80 GB RAM required → instant OOM.
//    → Scheduler thrashes between 10k threads → latency explodes.
//    → OS hits RLIMIT_NPROC → fork/thread fails → gateway crashes.
//
//  THE FIX:
//    ┌──────────────────────────────────────────────────────────────────┐
//    │  N request worker threads                                        │
//    │  └─ emit_analytics_log(log)  → push to queue   <1 μs, returns  │
//    └──────────────────────────┬───────────────────────────────────────┘
//                               │  std::queue<AnalyticsLog>
//                               │  (bounded: MAX_QUEUE_DEPTH = 50,000)
//    ┌──────────────────────────▼───────────────────────────────────────┐
//    │  1 background worker thread                                      │
//    │  └─ drains up to BATCH_SIZE=100 entries every FLUSH_INTERVAL_MS  │
//    │  └─ flush_redis()     : 100 pipelined XADD  (1 round-trip)      │
//    │  └─ flush_supabase()  : 1 bulk INSERT (JSON array POST)          │
//    └──────────────────────────────────────────────────────────────────┘
//
//  THROUGHPUT IMPACT:
//    Before : 10,000 req/s × 1 thread × 1 Supabase TCP conn = OOM
//    After  : 1 thread total, 100× fewer DB round-trips, 0 extra OS threads
// ============================================================================
#include <string>

struct AnalyticsLog {
    std::string req_id;
    std::string token_id;           // gateway_token → resolves to gateway_id via l1_cache
    std::string provider;
    std::string model;
    long long   duration_ms;
    int         status_code;
    std::string cache_status;       // HIT | MISS | SKIP | BLOCKED
    int         prompt_tokens;
    int         completion_tokens;
    bool        collect_logs;       // false → do not store prompt/response text in DB
    std::string user_prompt;
    std::string assistant_response;
    std::string dlp_status;         // CLEAN | FLAGGED_<RULE_ID> | BLOCKED_<RULE_ID>
};

// Push one log entry to the async queue.  Returns in <1 μs.  Never blocks.
// If the queue is full (Supabase backed up), the entry is silently dropped
// and a drop counter is incremented.  Gateway request is never stalled.
void emit_analytics_log(const AnalyticsLog& log);

// Start the background worker thread.  Call ONCE in main() at startup.
void start_analytics_worker();

// Signal the worker to stop, then block until the queue is fully drained.
// Call on SIGTERM / SIGINT before process exit for zero log loss.
void stop_analytics_worker();
