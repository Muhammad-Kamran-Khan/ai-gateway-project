// ============================================================================
//  Rate Limiter Microservice — direct hiredis (no redis-plus-plus)
// ============================================================================
#include <iostream>
#include <string>
#include <unordered_map>
#include <memory>
#include <fstream>
#include <chrono>
#include <grpcpp/grpcpp.h>
#include <hiredis/hiredis.h>
#include <hiredis/hiredis_ssl.h>

#include "ratelimit.grpc.pb.h"
#include "redis_helper.h"

using grpc::Server;
using grpc::ServerBuilder;
using grpc::ServerContext;
using grpc::Status;
using ratelimit::RateLimiterService;
using ratelimit::RateLimitRequest;
using ratelimit::RateLimitResponse;
using ratelimit::RefundRequest;
using ratelimit::RefundResponse;

static RedisConfig RLCFG;
static redisContext* rl_conn = nullptr;

struct PlanConfig { int limit; int window_seconds; };
static const std::unordered_map<std::string, PlanConfig> PLAN_TIERS = {
    {"free",    {15,   60}},
    {"basic",   {100,  60}},
    {"premium", {1000, 60}},
};

static void load_env() {
    std::ifstream f("../.env");
    if (!f.is_open()) f.open(".env");
    if (!f.is_open()) return;
    std::string redis_url = "tcp://127.0.0.1:6379";
    std::string line;
    while (std::getline(f, line)) {
        if (!line.empty() && line.back() == '\r') line.pop_back();
        if (line.rfind("REDIS_URL=", 0) == 0) redis_url = line.substr(10);
    }
    RLCFG = parse_redis_url(redis_url);
}

class RateLimiterServiceImpl final : public RateLimiterService::Service {

    Status CheckLimit(ServerContext*, const RateLimitRequest* req,
                      RateLimitResponse* reply) override {
        if (!rl_conn || rl_conn->err) {
            // Attempt reconnect
            if (rl_conn) { redisFree(rl_conn); rl_conn = nullptr; }
            rl_conn = redis_connect(RLCFG);
            if (!rl_conn) {
                std::cerr << "[RL] Redis reconnect failed — failing open\n";
                reply->set_allowed(true);
                return Status::OK;
            }
        }

        const std::string& plan = req->plan_type();
        auto it = PLAN_TIERS.find(plan);
        const PlanConfig cfg = (it != PLAN_TIERS.end()) ? it->second : PLAN_TIERS.at("free");

        auto now_ms  = std::chrono::duration_cast<std::chrono::milliseconds>(
                           std::chrono::system_clock::now().time_since_epoch()).count();
        long long win_ms = static_cast<long long>(cfg.window_seconds) * 1000LL;
        std::string key  = "rl:" + req->gateway_token();

        long long allowed = redis_sliding_window(
            rl_conn, key, now_ms, win_ms, cfg.limit, req->req_id());

        reply->set_allowed(allowed == 1);
        if (allowed == 0) {
            reply->set_error_message("Rate limit exceeded for plan: " + plan);
            std::cout << "[RL] BLOCKED token=" << req->gateway_token().substr(0,10) << "\n";
        }
        return Status::OK;
    }

    Status Refund(ServerContext*, const RefundRequest* req,
                  RefundResponse* reply) override {
        if (!rl_conn || rl_conn->err) { reply->set_success(false); return Status::OK; }
        redis_zrem(rl_conn, "rl:" + req->gateway_token(), req->req_id());
        reply->set_success(true);
        return Status::OK;
    }
};

int main() {
    load_env();

    rl_conn = redis_connect(RLCFG);
    if (!rl_conn) {
        std::cerr << "[RL] WARNING: Redis unavailable — rate limiter will fail-open.\n";
    } else {
        if (redis_ping(rl_conn))
            std::cout << "[RL] Redis connected: " << RLCFG.host << ":" << RLCFG.port
                      << (RLCFG.use_tls ? " (TLS)" : "") << "\n";
    }

    const std::string addr = "0.0.0.0:50051";
    RateLimiterServiceImpl service;
    ServerBuilder builder;
    builder.AddListeningPort(addr, grpc::InsecureServerCredentials());
    builder.RegisterService(&service);
    builder.SetMaxReceiveMessageSize(1 * 1024 * 1024);
    builder.SetMaxSendMessageSize(1 * 1024 * 1024);

    std::unique_ptr<Server> server(builder.BuildAndStart());
    std::cout << "[RL] Rate limiter listening on " << addr << "\n";
    std::cout << "[RL] Plans: free=15/min  basic=100/min  premium=1000/min\n";
    server->Wait();
    if (rl_conn) redisFree(rl_conn);
    return 0;
}