// ============================================================================
//  config.cpp  ─  Global state definitions + environment loading
// ============================================================================
#include "config.h"
#include <fstream>
#include <iostream>
#include <cstdlib>

// ─── Global definitions ───────────────────────────────────────────────────────
std::string REDIS_URL                   = "redis://127.0.0.1:6379";
std::string SUPABASE_URL                = "";
std::string SUPABASE_KEY                = "";
std::string GATEWAY_INTERNAL_GEMINI_KEY = "";
std::string RATE_LIMITER_URL            = "localhost:50051";   // ← NEW

RedisConfig REDIS_CFG;

// ─── L1 cache definition ──────────────────────────────────────────────────────
// Previously: std::unordered_map<std::string,std::string> l1_cache  (unbounded)
// Now:        LRUCache<std::string,std::string>(10,000)   (bounded, evicting)
LRUCache<std::string, std::string> l1_cache(L1_CACHE_CAPACITY);

redisContext*         main_redis_conn  = nullptr;
std::atomic<uint64_t> global_req_counter{0};

// ─── Environment loader ───────────────────────────────────────────────────────
void load_env_file() {
    // Try ../. env first (dev layout), then ./.env (Docker / production)
    std::ifstream f("../.env");
    if (!f.is_open()) f.open(".env");

    if (f.is_open()) {
        std::string line;
        while (std::getline(f, line)) {
            if (!line.empty() && line.back() == '\r') line.pop_back();
            if (line.empty() || line[0] == '#') continue;

            auto set_if = [&](const char* pfx, std::size_t plen, std::string& dst) {
                if (line.rfind(pfx, 0) == 0) dst = line.substr(plen);
            };
            set_if("REDIS_URL=",                   10, REDIS_URL);
            set_if("SUPABASE_URL=",                13, SUPABASE_URL);
            set_if("SUPABASE_ANON_KEY=",           18, SUPABASE_KEY);
            set_if("GATEWAY_INTERNAL_GEMINI_KEY=", 28, GATEWAY_INTERNAL_GEMINI_KEY);
            set_if("RATE_LIMITER_URL=",            17, RATE_LIMITER_URL);
        }
    }

    // Shell environment ALWAYS overrides .env — Docker / Render / Fly inject here
    auto override = [](const char* key, std::string& dst) {
        if (const char* v = getenv(key)) dst = v;
    };
    override("REDIS_URL",                   REDIS_URL);
    override("SUPABASE_URL",                SUPABASE_URL);
    override("SUPABASE_ANON_KEY",           SUPABASE_KEY);
    override("GATEWAY_INTERNAL_GEMINI_KEY", GATEWAY_INTERNAL_GEMINI_KEY);
    override("RATE_LIMITER_URL",            RATE_LIMITER_URL);

    // httplib::SSLClient takes bare hostname — strip https://
    if (SUPABASE_URL.rfind("https://", 0) == 0)
        SUPABASE_URL = SUPABASE_URL.substr(8);

    // Parse once — all modules share REDIS_CFG
    REDIS_CFG = parse_redis_url(REDIS_URL);

    std::cout << "[CONFIG] Redis        : " << REDIS_CFG.host << ":" << REDIS_CFG.port
              << (REDIS_CFG.use_tls ? " (TLS/rediss://)" : " (plain)") << "\n"
              << "[CONFIG] Supabase     : " << (SUPABASE_URL.empty() ? "NOT SET" : SUPABASE_URL) << "\n"
              << "[CONFIG] Rate limiter : " << RATE_LIMITER_URL << "\n"
              << "[CONFIG] L1 capacity  : " << L1_CACHE_CAPACITY << " entries (~20 MB max)\n";
}
