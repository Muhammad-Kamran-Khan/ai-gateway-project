#pragma once
// ============================================================================
//  redis_helper.h  — Direct hiredis wrapper with CONNECTION POOLING
//  Scale Edition: Replaces unbounded thread_local connections with a bounded
//  Thread-Safe Pool. Prevents Upstash connection exhaustion.
// ============================================================================
#include <hiredis/hiredis.h>
#include <hiredis/hiredis_ssl.h>
#include <string>
#include <vector>
#include <iostream>
#include <cstring>
#include <mutex>
#include <condition_variable>
#include <queue>

struct RedisConfig {
    std::string host;
    int         port     = 6379;
    std::string password;
    bool        use_tls  = false;
};

inline RedisConfig parse_redis_url(const std::string& url) {
    RedisConfig cfg;
    if (url.empty()) return cfg;
    if (url.rfind("rediss://", 0) == 0) cfg.use_tls = true;
    size_t scheme_end = url.find("://");
    if (scheme_end == std::string::npos) { cfg.host = url; return cfg; }
    std::string rest = url.substr(scheme_end + 3);
    size_t at = rest.rfind('@');
    if (at != std::string::npos) {
        std::string userinfo = rest.substr(0, at);
        rest = rest.substr(at + 1);
        size_t colon = userinfo.find(':');
        if (colon != std::string::npos) cfg.password = userinfo.substr(colon + 1);
    }
    size_t colon = rest.rfind(':');
    if (colon != std::string::npos) {
        cfg.host = rest.substr(0, colon);
        try { cfg.port = std::stoi(rest.substr(colon + 1)); } catch (...) {}
    } else { cfg.host = rest; }
    return cfg;
}

inline redisContext* redis_connect(const RedisConfig& cfg) {
    redisContext* c = nullptr;
    if (cfg.use_tls) {
        redisSSLContextError ssl_err = REDIS_SSL_CTX_NONE;
        redisSSLContext* ssl = redisCreateSSLContext(nullptr, nullptr, nullptr, nullptr, nullptr, &ssl_err);
        if (!ssl) return nullptr;
        redisOptions opts = {0};
        REDIS_OPTIONS_SET_TCP(&opts, cfg.host.c_str(), cfg.port);
        opts.connect_timeout = nullptr;
        c = redisConnectWithOptions(&opts);
        if (!c || c->err) { if (c) redisFree(c); redisFreeSSLContext(ssl); return nullptr; }
        if (redisInitiateSSLWithContext(c, ssl) != REDIS_OK) { redisFree(c); redisFreeSSLContext(ssl); return nullptr; }
        redisFreeSSLContext(ssl);
    } else {
        c = redisConnect(cfg.host.c_str(), cfg.port);
        if (!c || c->err) { if (c) redisFree(c); return nullptr; }
    }
    if (!cfg.password.empty()) {
        redisReply* r = (redisReply*)redisCommand(c, "AUTH default %s", cfg.password.c_str());
        if (!r || r->type == REDIS_REPLY_ERROR) { if (r) freeReplyObject(r); redisFree(c); return nullptr; }
        freeReplyObject(r);
    }
    return c;
}

// ─── THREAD-SAFE CONNECTION POOL ──────────────────────────────────────────────
class RedisPool {
public:
    static RedisPool& get_instance() { static RedisPool instance; return instance; }

    void init(const RedisConfig& cfg, int pool_size = 32) {
        std::lock_guard<std::mutex> lock(mu_);
        if (initialized_) return;
        cfg_ = cfg;
        for (int i = 0; i < pool_size; ++i) {
            redisContext* c = redis_connect(cfg);
            if (c) pool_.push(c);
        }
        initialized_ = true;
        std::cout << "[REDIS POOL] Initialized with " << pool_.size() << " persistent connections.\n";
    }

    redisContext* acquire() {
        std::unique_lock<std::mutex> lock(mu_);
        cv_.wait(lock, [this]() { return !pool_.empty(); });
        redisContext* c = pool_.front();
        pool_.pop();
        if (c && c->err) { redisFree(c); c = redis_connect(cfg_); } // Auto-reconnect
        return c;
    }

    void release(redisContext* c) {
        if (!c) return;
        std::lock_guard<std::mutex> lock(mu_);
        if (c->err) { redisFree(c); c = redis_connect(cfg_); }
        if (c) pool_.push(c);
        cv_.notify_one();
    }

private:
    RedisPool() : initialized_(false) {}
    std::queue<redisContext*> pool_;
    std::mutex mu_;
    std::condition_variable cv_;
    RedisConfig cfg_;
    bool initialized_;
};

// RAII Wrapper to automatically acquire/release connections safely
class PooledRedis {
    redisContext* ctx_;
public:
    PooledRedis() { ctx_ = RedisPool::get_instance().acquire(); }
    ~PooledRedis() { if (ctx_) RedisPool::get_instance().release(ctx_); }
    
    // Prevent copies
    PooledRedis(const PooledRedis&) = delete;
    PooledRedis& operator=(const PooledRedis&) = delete;
    
    redisContext* get() const { return ctx_; }
    operator redisContext*() const { return ctx_; } // Implicit conversion
    explicit operator bool() const { return ctx_ != nullptr; }
    redisContext* operator->() const { return ctx_; }
};

// ─── Safe command helpers (Unchanged, they just take PooledRedis now) ─────────
inline bool redis_ping(redisContext* c) {
    if (!c || c->err) return false;
    redisReply* r = (redisReply*)redisCommand(c, "PING");
    bool ok = r && r->type == REDIS_REPLY_STATUS && strncmp(r->str, "PONG", 4) == 0;
    if (r) freeReplyObject(r);
    return ok;
}

inline std::string redis_get(redisContext* c, const std::string& key) {
    if (!c || c->err) return "";
    redisReply* r = (redisReply*)redisCommand(c, "GET %s", key.c_str());
    std::string val;
    if (r && r->type == REDIS_REPLY_STRING) val = std::string(r->str, r->len);
    if (r) freeReplyObject(r);
    return val;
}

inline bool redis_setex(redisContext* c, const std::string& key, int ttl, const std::string& val) {
    if (!c || c->err) return false;
    redisReply* r = (redisReply*)redisCommand(c, "SETEX %s %d %b", key.c_str(), ttl, val.data(), val.size());
    bool ok = r && r->type == REDIS_REPLY_STATUS;
    if (r) freeReplyObject(r);
    return ok;
}

inline bool redis_del(redisContext* c, const std::string& key) {
    if (!c || c->err) return false;
    redisReply* r = (redisReply*)redisCommand(c, "DEL %s", key.c_str());
    if (r) freeReplyObject(r);
    return true;
}

inline bool redis_expire(redisContext* c, const std::string& key, int ttl) {
    if (!c || c->err) return false;
    redisReply* r = (redisReply*)redisCommand(c, "EXPIRE %s %d", key.c_str(), ttl);
    if (r) freeReplyObject(r);
    return true;
}

inline bool redis_hset(redisContext* c, const std::string& key, const std::vector<std::pair<std::string,std::string>>& fvs) {
    if (!c || c->err || fvs.empty()) return false;
    std::vector<const char*> argv; std::vector<size_t> argvlen;
    argv.push_back("HSET"); argvlen.push_back(4);
    argv.push_back(key.c_str()); argvlen.push_back(key.size());
    for (auto& p : fvs) {
        argv.push_back(p.first.c_str()); argvlen.push_back(p.first.size());
        argv.push_back(p.second.c_str()); argvlen.push_back(p.second.size());
    }
    redisReply* r = (redisReply*)redisCommandArgv(c, static_cast<int>(argv.size()), argv.data(), argvlen.data());
    if (r) freeReplyObject(r);
    return true;
}

inline long long redis_sliding_window(redisContext* c, const std::string& key, long long now_ms, long long window_ms, int limit, const std::string& member) {
    if (!c || c->err) return 1; // fail-open
    const char* lua = R"(
        local key=KEYS[1]
        local now=tonumber(ARGV[1])
        local win=tonumber(ARGV[2])
        local lim=tonumber(ARGV[3])
        local mem=ARGV[4]
        redis.call('ZREMRANGEBYSCORE',key,'-inf',now-win)
        local cnt=redis.call('ZCARD',key)
        if cnt<lim then
            redis.call('ZADD',key,now,mem)
            redis.call('PEXPIRE',key,win)
            return 1
        end
        return 0
    )";
    std::string now_s = std::to_string(now_ms), win_s = std::to_string(window_ms), lim_s = std::to_string(limit);
    const char* keys[1] = { key.c_str() };
    const char* argv_[4] = { now_s.c_str(), win_s.c_str(), lim_s.c_str(), member.c_str() };
    size_t klen[1] = { key.size() };
    size_t alen[4] = { now_s.size(), win_s.size(), lim_s.size(), member.size() };
    std::vector<const char*> av = { "EVAL", lua, "1", keys[0], argv_[0], argv_[1], argv_[2], argv_[3] };
    std::vector<size_t> al = { 4, strlen(lua), 1, klen[0], alen[0], alen[1], alen[2], alen[3] };
    redisReply* r = (redisReply*)redisCommandArgv(c, static_cast<int>(av.size()), av.data(), al.data());
    long long result = 1; 
    if (r) { if (r->type == REDIS_REPLY_INTEGER) result = r->integer; freeReplyObject(r); }
    return result;
}

inline bool redis_zrem(redisContext* c, const std::string& key, const std::string& member) {
    if (!c || c->err) return false;
    redisReply* r = (redisReply*)redisCommand(c, "ZREM %s %s", key.c_str(), member.c_str());
    if (r) freeReplyObject(r);
    return true;
}

inline bool redis_xadd(redisContext* c, const std::string& stream, const std::vector<std::pair<std::string,std::string>>& fields) {
    if (!c || c->err || fields.empty()) return false;
    std::vector<const char*> argv; std::vector<size_t> argvlen;
    static const char* maxlen = "MAXLEN", *tilde = "~", *cap = "100000", *star = "*";
    argv.push_back("XADD"); argvlen.push_back(4);
    argv.push_back(stream.c_str()); argvlen.push_back(stream.size());
    argv.push_back(maxlen); argvlen.push_back(6);
    argv.push_back(tilde); argvlen.push_back(1);
    argv.push_back(cap); argvlen.push_back(6);
    argv.push_back(star); argvlen.push_back(1);
    for (auto& f : fields) {
        argv.push_back(f.first.c_str()); argvlen.push_back(f.first.size());
        argv.push_back(f.second.c_str()); argvlen.push_back(f.second.size());
    }
    redisReply* r = (redisReply*)redisCommandArgv(c, static_cast<int>(argv.size()), argv.data(), argvlen.data());
    if (r) freeReplyObject(r);
    return true;
}