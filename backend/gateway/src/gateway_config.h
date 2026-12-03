#pragma once
#include <string>

// ─── Config fetch (Supabase → Redis L2 → in-process L1) ──────────────────────
std::string get_gateway_config_json(const std::string& gateway_token);

// ─── Safe JSON extractors (never throw; return safe defaults on any error) ───
std::string extract_safe_json_string(const std::string& json,
                                     const std::string& key1,
                                     const std::string& key2 = "");

bool        extract_safe_json_bool  (const std::string& json,
                                     const std::string& key1,
                                     const std::string& key2);

int64_t     extract_safe_json_int64 (const std::string& json,
                                     const std::string& key1,
                                     const std::string& key2);

// Extract config["dlp_rules"][category]["prompt"] → action string
std::string extract_dlp_prompt_action(const std::string& json,
                                      const std::string& category);

// Minimal JSON string escaper (handles ", \n, \r, \t, backslash)
std::string escape_json(const std::string& s);
