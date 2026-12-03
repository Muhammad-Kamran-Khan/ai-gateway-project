#pragma once
#include "providers.h"
#include <string>

// Executes providers in order from the saved fallback chain.
// chain_key = "text_chain" | "image_chain"
// On success, sets used_provider + used_model and returns the payload string.
// Returns "" when all providers are exhausted.
std::string execute_from_chain(
    const std::string&  request_body,
    const std::string&  gateway_config_json,
    const RequestContext& ctx,
    const std::string&  chain_key,
    int&                p_tokens,
    int&                c_tokens,
    std::string&        used_provider,
    std::string&        used_model);
