#pragma once
// ============================================================================
//  config.h  ─  Global runtime state  (scale edition)
//
//  DIFF FROM ORIGINAL
//  ─────────────────────────────────────────────────────────────────────────
//  REMOVED  std::unordered_map<std::string, std::string> l1_cache
//  REMOVED  std::shared_mutex l1_mutex
//  ADDED    LRUCache<std::string, std::string> l1_cache(L1_CACHE_CAPACITY)
//           ─ Bounded to 10,000 entries ≈ 20 MB max.  Evicts LRU on overflow.
//           ─ Self-locking (std::mutex internally).  No external mutex needed.
//
//  ADDED    RATE_LIMITER_URL
//           ─ Set to "localhost:50051" by default.
//           ─ Override via env var to point at a separate Render/Fly service.
// ============================================================================
#include <string>
#include <atomic>
#include "redis_helper.h"
#include "lru_cache.h"

// ─── Environment-sourced globals ──────────────────────────────────────────────
extern std::string REDIS_URL;
extern std::string SUPABASE_URL;
extern std::string SUPABASE_KEY;
extern std::string GATEWAY_INTERNAL_GEMINI_KEY;
extern std::string RATE_LIMITER_URL;      // gRPC target; default = localhost:50051

extern RedisConfig REDIS_CFG;             // parsed once from REDIS_URL at boot

// ─── L1 config cache ─────────────────────────────────────────────────────────
//  gateway_token → merged config JSON string
//  Capacity: 10,000 entries.  Each entry ≈ 2 KB → 20 MB worst-case.
//  Evicts least-recently-used token config when capacity is reached.
//  Thread-safe via internal mutex — callers use .get() / .put() / .erase().
static constexpr std::size_t L1_CACHE_CAPACITY = 10'000;
extern LRUCache<std::string, std::string> l1_cache;

// ─── Main-thread Redis handle ─────────────────────────────────────────────────
//  Used ONLY in main() for:
//    - boot ping to verify Redis is reachable
//    - setup_redis_vector_index()
//  All worker threads call get_thread_redis(REDIS_CFG) for their own handles.
extern redisContext* main_redis_conn;

extern std::atomic<uint64_t> global_req_counter;

void load_env_file();
