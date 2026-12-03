#pragma once
#include <string>
#include <vector>

void setup_redis_vector_index();

// ─── L1: exact-match cache ────────────────────────────────────────────────────
// Stores already-escaped LLM response text.  key = hash(model + normalized_prompt)
std::string check_exact_match_cache(const std::string& cache_key);
void        save_exact_match_cache (const std::string& cache_key,
                                    const std::string& response_escaped,
                                    int ttl_seconds);

// ─── L2: semantic (vector) cache ─────────────────────────────────────────────
std::vector<float> generate_embedding(const std::string& text,
                                      const std::string& api_key);

std::string search_semantic_cache(const std::vector<float>& query_vec,
                                  const std::string& model_name);

void save_to_semantic_cache(const std::vector<float>& prompt_vec,
                            const std::string& response_escaped,
                            const std::string& model_name,
                            int ttl_seconds);

// ─── Helpers ──────────────────────────────────────────────────────────────────
std::string normalize_prompt(std::string text);
std::string vector_to_blob(const std::vector<float>& vec);
