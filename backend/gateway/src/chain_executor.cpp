#include "chain_executor.h"
#include "gateway_config.h"
#include <simdjson.h>
#include <iostream>

std::string execute_from_chain(
    const std::string&    body,
    const std::string&    cfg,
    const RequestContext& ctx,
    const std::string&    chain_key,
    int& pt, int& ct,
    std::string& used_provider,
    std::string& used_model)
{
    // ── 1. Parse chain JSON array from config ─────────────────────────────────
    struct Node { std::string provider; std::string model; int timeout_ms; };
    std::vector<Node> chain;

    try {
        simdjson::ondemand::parser p;
        simdjson::padded_string ps(cfg);
        simdjson::ondemand::document d = p.iterate(ps);
        for (auto node : d[chain_key].get_array()) {
            Node n{"openai", "gpt-4o-mini", 10000};
            for (auto f : node.get_object()) {
                std::string_view k = f.unescaped_key().value();
                if      (k == "provider")   n.provider   = std::string(f.value().get_string().value());
                else if (k == "model")      n.model      = std::string(f.value().get_string().value());
                else if (k == "timeout_ms") n.timeout_ms = static_cast<int>(f.value().get_int64().value());
            }
            chain.push_back(std::move(n));
        }
    } catch (...) {}

    // ── 2. Legacy fallback when no chain is saved ─────────────────────────────
    if (chain.empty()) {
        std::cout << "[DEBUG-CHAIN] Text chain is empty, populating default fallbacks.\n";
        chain.push_back({ctx.provider, ctx.actual_model, 15000});
        // Auto cross-provider fallback
        if (ctx.provider == "google") {
            chain.push_back({"openai",    "gpt-4o-mini",       10000});
            chain.push_back({"anthropic", "claude-3-haiku-20240307", 10000});
        } else if (ctx.provider == "openai") {
            chain.push_back({"google",    "gemini-2.0-flash",  10000});
            chain.push_back({"anthropic", "claude-3-haiku-20240307", 10000});
        } else if (ctx.provider == "anthropic") {
            chain.push_back({"google",    "gemini-2.0-flash",  10000});
            chain.push_back({"openai",    "gpt-4o-mini",       10000});
        }
    }

    // ── 3. Try each node in order ─────────────────────────────────────────────
    for (const auto& node : chain) {
        std::cout << "[DEBUG-CHAIN] Attempting to extract API key for provider: " << node.provider << "\n";
        
        // Resolve API key (support both "google" and "gemini" key names)
        std::string api_key = extract_safe_json_string(cfg, "api_keys", node.provider);
        if (api_key.empty() && node.provider == "google")
            api_key = extract_safe_json_string(cfg, "api_keys", "gemini");
        if (api_key.empty() && node.provider == "anthropic")
            api_key = extract_safe_json_string(cfg, "api_keys", "claude");

        if (api_key.empty()) {
            std::cout << "⏭️  [CHAIN] No key found in config for " << node.provider << "/" << node.model << " - Skipping node.\n";
            continue;
        }
        std::cout << "🔗 [CHAIN] Valid key found! Trying " << node.provider << "/" << node.model << "\n";

        // Build a step context with this node's provider/model
        RequestContext step = ctx;
        step.provider     = node.provider;
        step.actual_model = node.model;

        std::string result;
        if      (node.provider == "google")    result = execute_gemini_call   (body, api_key, step, pt, ct);
        else if (node.provider == "anthropic") result = execute_anthropic_call(body, api_key, node.model, pt, ct);
        else                                   result = execute_openai_call   (body, api_key, node.model, pt, ct);

        if (!result.empty()) {
            used_provider = node.provider;
            used_model    = node.model;
            std::cout << "✅ [CHAIN] Request succeeded with " << node.provider << "/" << node.model << "\n";
            return result;
        }
        std::cout << "⚠️  [CHAIN] " << node.provider << " failed — trying next\n";
    }
    std::cout << "[DEBUG-CHAIN] Exhausted all nodes in fallback chain.\n";
    return "";  // All exhausted
}