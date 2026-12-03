#pragma once
#include <string>
#include <vector>
#include <regex>
#include <memory>

struct DLPRule {
    std::string id;
    std::regex  pattern;
};

class DLPEngine {
public:
    DLPEngine();

    // Returns list of matched rule IDs (empty = clean)
    std::vector<std::string> scan(const std::string& text) const;

private:
    std::vector<DLPRule> rules_;
    void add(const std::string& id, const std::string& pattern, bool icase = false);
};

extern std::unique_ptr<DLPEngine> dlp_engine;
