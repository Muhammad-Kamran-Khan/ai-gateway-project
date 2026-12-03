// #include "dlp_engine.h"
// #include <iostream>

// std::unique_ptr<DLPEngine> dlp_engine;

// void DLPEngine::add(const std::string& id, const std::string& pattern, bool icase) {
//     try {
//         auto flags = std::regex_constants::ECMAScript | std::regex_constants::optimize;
//         if (icase) flags |= std::regex_constants::icase;
//         rules_.push_back({id, std::regex(pattern, flags)});
//     } catch (const std::regex_error& e) {
//         std::cerr << "[DLP] Failed to compile rule " << id << ": " << e.what() << std::endl;
//     }
// }

// DLPEngine::DLPEngine() {
//     std::cout << "[DLP] Compiling Gitleaks rulesets..." << std::endl;
//     add("AWS_ACCESS_TOKEN",     R"(\b((?:A3T[A-Z0-9]|AKIA|ASIA|ABIA|ACCA)[A-Z2-7]{16})\b)");
//     add("GITHUB_PAT_OAUTH",     R"(\b(gh[puso]_[0-9a-zA-Z]{36})\b)");
//     add("SLACK_TOKEN",          R"(\b(xox[bpos]-(?:\d+-){1,3}[a-zA-Z0-9]+)\b)");
//     add("STRIPE_KEY",           R"(\b((?:sk|rk)_(?:test|live|prod)_[a-zA-Z0-9]{10,99})\b)");
//     add("OPENAI_API_KEY",       R"(\b(sk-(?:proj|svcacct|admin)-[A-Za-z0-9_-]{50,}|sk-[a-zA-Z0-9]{20}T3BlbkFJ[a-zA-Z0-9]{20})\b)");
//     add("GOOGLE_GCP_KEY",       R"(\b(AIza[0-9A-Za-z\-_]{35})\b)");
//     add("FINANCIAL_CREDIT_CARD",R"(\b(?:\d[ -]*?){13,16}\b)");
//     add("PII_EMAIL",            R"([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})");
//     add("ANTHROPIC_KEY",        R"(\b(sk-ant-[a-zA-Z0-9\-_]{50,})\b)");
//     add("GENERIC_API_KEY",
//         R"((?:access|auth|api|credential|key|secret|token)[\s'"]{0,3}(?:=|>|:|=>)\s*([a-zA-Z0-9_-]{20,}))",
//         true);
//     std::cout << "[DLP] " << rules_.size() << " rules compiled." << std::endl;
// }

// std::vector<std::string> DLPEngine::scan(const std::string& text) const {
//     std::vector<std::string> hits;
//     if (text.empty()) return hits;
//     for (const auto& rule : rules_) {
//         if (std::regex_search(text, rule.pattern))
//             hits.push_back(rule.id);
//     }
//     return hits;
// }
#include "dlp_engine.h"
#include <iostream>

std::unique_ptr<DLPEngine> dlp_engine;

void DLPEngine::add(const std::string& id, const std::string& pattern, bool icase) {
    try {
        auto flags = std::regex_constants::ECMAScript | std::regex_constants::optimize;
        if (icase) flags |= std::regex_constants::icase;
        rules_.push_back({id, std::regex(pattern, flags)});
    } catch (const std::regex_error& e) {
        std::cerr << "[DLP] Failed to compile rule " << id << ": " << e.what() << std::endl;
    }
}

DLPEngine::DLPEngine() {
    std::cout << "[DLP] Compiling Gitleaks rulesets..." << std::endl;
    add("AWS_ACCESS_TOKEN",     R"(\b((?:A3T[A-Z0-9]|AKIA|ASIA|ABIA|ACCA)[A-Z2-7]{16})\b)");
    add("GITHUB_PAT_OAUTH",     R"(\b(gh[puso]_[0-9a-zA-Z]{36})\b)");
    add("SLACK_TOKEN",          R"(\b(xox[bpos]-(?:\d+-){1,3}[a-zA-Z0-9]+)\b)");
    add("STRIPE_KEY",           R"(\b((?:sk|rk)_(?:test|live|prod)_[a-zA-Z0-9]{10,99})\b)");
    add("OPENAI_API_KEY",       R"(\b(sk-(?:proj|svcacct|admin)-[A-Za-z0-9_-]{50,}|sk-[a-zA-Z0-9]{20}T3BlbkFJ[a-zA-Z0-9]{20})\b)");
    add("GOOGLE_GCP_KEY",       R"(\b(AIza[0-9A-Za-z\-_]{35})\b)");
    add("FINANCIAL_CREDIT_CARD",R"(\b(?:\d[ -]*?){13,16}\b)");
    add("PII_EMAIL",            R"([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})");
    add("ANTHROPIC_KEY",        R"(\b(sk-ant-[a-zA-Z0-9\-_]{50,})\b)");
    add("GENERIC_API_KEY",
        R"((?:access|auth|api|credential|key|secret|token)[\s'"]{0,3}(?:=|>|:|=>)\s*([a-zA-Z0-9_-]{20,}))",
        true);
    std::cout << "[DLP] " << rules_.size() << " rules compiled." << std::endl;
}

std::vector<std::string> DLPEngine::scan(const std::string& text) const {
    std::vector<std::string> hits;
    if (text.empty()) return hits;
    for (const auto& rule : rules_) {
        if (std::regex_search(text, rule.pattern))
            hits.push_back(rule.id);
    }
    return hits;
}