#pragma once
#include <string>

// ─── Request context (parsed from the incoming OpenAI-format body) ────────────
struct RequestContext {
    std::string full_model_string;   // e.g. "google/gemini-2.0-flash"
    std::string provider;            // "google" | "openai" | "anthropic"
    std::string actual_model;        // model name after the slash
    std::string last_prompt;         // last user message (plain text)
    std::string full_text_for_dlp;   // all message text concatenated for scanning
    int         message_count  = 0;
    bool        is_valid_json  = false;
    bool        has_images     = false;
    double      temperature    = -1.0;
    double      top_p          = -1.0;
    int64_t     max_tokens     = -1;
    bool        is_json_mode   = false;
    bool        stream         = false;
};

// Parse and lightly validate an incoming chat/completions body.
// Sets is_valid_json = false on structural errors.
RequestContext parse_and_validate_request(const std::string& body);

// ─── LLM provider call functions ─────────────────────────────────────────────
// All return:  R"("content": "<escaped_text>")"  on success, or "" on failure.
// tool_calls variant returns:  R"("tool_calls": [...])"

std::string execute_gemini_call   (const std::string& request_body,
                                   const std::string& api_key,
                                   const RequestContext& ctx,
                                   int& p_tokens, int& c_tokens);

std::string execute_openai_call   (const std::string& request_body,
                                   const std::string& api_key,
                                   const std::string& model,
                                   int& p_tokens, int& c_tokens);

std::string execute_anthropic_call(const std::string& request_body,
                                   const std::string& api_key,
                                   const std::string& model,
                                   int& p_tokens, int& c_tokens);

// ─── Embeddings (Gemini text-embedding-004, 768-dim) ─────────────────────────
// Returns raw JSON array string of floats e.g. [0.1,0.2,...]  or "" on failure.
std::string execute_embedding_call(const std::string& input_text,
                                   const std::string& api_key);

// ─── Image generation (OpenAI DALL-E) ────────────────────────────────────────
// Returns image URL on success, "" on failure.
std::string execute_image_generation(const std::string& prompt,
                                     const std::string& model,
                                     int n,
                                     const std::string& api_key);
// ─── Image generation (Google Gemini) ────────────────────────────────────────
std::string execute_google_image_generation(const std::string& prompt,
                                            const std::string& model,
                                            int n,
                                            const std::string& api_key);
