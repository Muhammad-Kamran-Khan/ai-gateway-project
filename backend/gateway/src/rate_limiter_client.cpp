// ============================================================================
//  rate_limiter_client.cpp
// ============================================================================
#include "rate_limiter_client.h"
#include "config.h"
#include <iostream>
#include <chrono>

std::unique_ptr<RateLimiterClient> rate_limiter;

bool RateLimiterClient::CheckLimit(const std::string& token,
                                   const std::string& req_id,
                                   const std::string& plan) {
    ratelimit::RateLimitRequest req;
    req.set_gateway_token(token);
    req.set_req_id(req_id);
    req.set_plan_type(plan);

    ratelimit::RateLimitResponse reply;
    grpc::ClientContext ctx;
    ctx.set_deadline(
        std::chrono::system_clock::now() + std::chrono::milliseconds(200));

    auto status = stub_->CheckLimit(&ctx, req, &reply);
    if (!status.ok()) {
        if (status.error_code() != grpc::StatusCode::DEADLINE_EXCEEDED)
            std::cerr << "[RL] gRPC error " << status.error_code()
                      << ": " << status.error_message() << "\n";
        return true;   // fail-open
    }
    return reply.allowed();
}

void RateLimiterClient::Refund(const std::string& token,
                               const std::string& req_id) {
    ratelimit::RefundRequest req;
    req.set_gateway_token(token);
    req.set_req_id(req_id);

    ratelimit::RefundResponse reply;
    grpc::ClientContext ctx;
    ctx.set_deadline(
        std::chrono::system_clock::now() + std::chrono::milliseconds(200));

    stub_->Refund(&ctx, req, &reply);   // errors intentionally ignored
}

// ─── Factory ──────────────────────────────────────────────────────────────────
// RATE_LIMITER_URL is set by config.cpp from env.
// To deploy rate limiter on a separate Render/Fly service:
//   Service A (gateway):      set RATE_LIMITER_URL=rate-limiter-service:50051
//   Service B (rate limiter): expose port 50051
//   No code changes needed.
std::unique_ptr<RateLimiterClient> make_rate_limiter_client() {
    auto channel = grpc::CreateChannel(
        RATE_LIMITER_URL,
        grpc::InsecureChannelCredentials());   // use SslCredentials() for production TLS
    std::cout << "[RL] Rate limiter channel → " << RATE_LIMITER_URL << "\n";
    return std::make_unique<RateLimiterClient>(std::move(channel));
}
