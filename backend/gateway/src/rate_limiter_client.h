#pragma once
// ============================================================================
//  rate_limiter_client.h  ─  gRPC client for rate limiter microservice
//
//  SCALE CHANGE:
//  ─ Added make_rate_limiter_client() factory function.
//  ─ Factory reads RATE_LIMITER_URL from config (set from env var).
//  ─ Default: "localhost:50051" (same as original behaviour).
//  ─ Override: set RATE_LIMITER_URL=<host>:<port> to point at a separate
//    Render/Fly service — no code change required.
// ============================================================================
#include <string>
#include <memory>
#include <grpcpp/grpcpp.h>
#include "ratelimit.grpc.pb.h"

class RateLimiterClient {
public:
    explicit RateLimiterClient(std::shared_ptr<grpc::Channel> channel)
        : stub_(ratelimit::RateLimiterService::NewStub(channel)) {}

    // Returns true = allowed.
    // Returns true on gRPC outage (DEADLINE_EXCEEDED) — fail-open by design.
    // Availability > perfect rate limiting during infrastructure incidents.
    bool CheckLimit(const std::string& token,
                    const std::string& req_id,
                    const std::string& plan);

    // Refund one quota slot.  Call on cache HIT, DLP block, or parse error.
    // Best-effort — errors ignored.
    void Refund(const std::string& token, const std::string& req_id);

private:
    std::unique_ptr<ratelimit::RateLimiterService::Stub> stub_;
};

extern std::unique_ptr<RateLimiterClient> rate_limiter;

// Factory: creates client pointing at RATE_LIMITER_URL (from config).
// Call ONCE in main() after load_env_file().
std::unique_ptr<RateLimiterClient> make_rate_limiter_client();
