#include "providers.h"
#include "gateway_config.h"  // escape_json
#include <httplib.h>
#include <simdjson.h>
#include <regex>
#include <iostream>

// ─── Request parser ───────────────────────────────────────────────────────────
RequestContext parse_and_validate_request(const std::string& body) {
    RequestContext ctx;
    try {
        simdjson::ondemand::parser parser;
        simdjson::padded_string pb(body);
        simdjson::ondemand::document doc = parser.iterate(pb);
        ctx.is_valid_json = true;

        // ── Pass 1: top-level scalars ─────────────────────────────────────────
        simdjson::ondemand::object obj1 = doc.get_object();
        for (auto field : obj1) {
            std::string_view k = field.unescaped_key().value();
            if (k == "model") {
                ctx.full_model_string = std::string(field.value().get_string().value());
                auto slash = ctx.full_model_string.find('/');
                if (slash != std::string::npos) {
                    ctx.provider     = ctx.full_model_string.substr(0, slash);
                    ctx.actual_model = ctx.full_model_string.substr(slash + 1);
                } else {
                    ctx.actual_model = ctx.full_model_string;
                    ctx.provider     = (ctx.actual_model.find("gemini") != std::string::npos)
                                       ? "google" : "openai";
                }
            } else if (k == "temperature")    ctx.temperature  = field.value().get_double().value();
            else if (k == "top_p")            ctx.top_p        = field.value().get_double().value();
            else if (k == "max_tokens")       ctx.max_tokens   = field.value().get_int64().value();
            else if (k == "stream")           ctx.stream       = field.value().get_bool().value_unsafe();
            else if (k == "response_format") {
                for (auto rf : field.value().get_object()) {
                    if (rf.unescaped_key().value() == "type"
                        && std::string(rf.value().get_string().value()) == "json_object")
                        ctx.is_json_mode = true;
                }
            }
        }
        if (ctx.full_model_string.empty()) { ctx.is_valid_json = false; return ctx; }

        // ── Pass 2: messages ──────────────────────────────────────────────────
        doc.rewind();
        simdjson::ondemand::object obj2 = doc.get_object();
        for (auto field : obj2) {
            if (field.unescaped_key().value() != "messages") continue;
            for (auto msg : field.value().get_array()) {
                ctx.message_count++;
                std::string role;
                bool has_role = false, has_content = false;

                for (auto mf : msg.get_object()) {
                    std::string_view mk = mf.unescaped_key().value();
                    if (mk == "role") {
                        role = std::string(mf.value().get_string().value());
                        has_role = true;
                    } else if (mk == "content") {
                        auto vt = mf.value().type();
                        if (mf.value().is_null()) continue;
                        has_content = true;
                        
                        if (vt.value() == simdjson::ondemand::json_type::string) {
                            std::string txt = std::string(mf.value().get_string().value());
                            ctx.full_text_for_dlp += txt + " ";
                            if (role == "user") ctx.last_prompt = txt;
                        } else if (vt.value() == simdjson::ondemand::json_type::array) {
                            ctx.has_images = true;
                            for (auto item : mf.value().get_array()) {
                                std::string type, text_val;
                                for (auto f : item.get_object()) {
                                    std::string_view sk = f.unescaped_key().value();
                                    if (sk == "type") type     = std::string(f.value().get_string().value());
                                    if (sk == "text") text_val = std::string(f.value().get_string().value());
                                }
                                if (!text_val.empty()) {
                                    ctx.full_text_for_dlp += text_val + " ";
                                    if (type == "text" && role == "user") ctx.last_prompt = text_val;
                                }
                            }
                        }
                    }
                }
                if (!has_role || (role == "user" && !has_content))
                    ctx.is_valid_json = false;
            }
        }
    } catch (...) { ctx.is_valid_json = false; }
    return ctx;
}

// ─── Google Gemini ────────────────────────────────────────────────────────────
std::string execute_gemini_call(const std::string& body, const std::string& key,
                                const RequestContext& ctx, int& pt, int& ct) {
    std::cout << "🌐 [GEMINI] Calling " << ctx.actual_model << "\n";
    try {
        simdjson::ondemand::parser parser;
        simdjson::padded_string pb(body);
        simdjson::ondemand::document doc = parser.iterate(pb);

        std::string contents = "[", sys_inst, tools_json;
        bool first = true;

        for (auto field : doc.get_object()) {
            if (field.unescaped_key().value() != "messages") continue;
            for (auto msg : field.value().get_array()) {
                std::string role, cstr, carr_json, tcalls_json, tname;
                bool is_multi = false;
                for (auto mf : msg.get_object()) {
                    std::string_view mk = mf.unescaped_key().value();
                    if      (mk == "role")       role       = std::string(mf.value().get_string().value());
                    else if (mk == "name")       tname      = std::string(mf.value().get_string().value());
                    else if (mk == "tool_calls") tcalls_json= std::string(mf.value().raw_json().value());
                    else if (mk == "content") {
                        if (mf.value().type() == simdjson::ondemand::json_type::string)
                            cstr = std::string(mf.value().get_string().value());
                        else if (mf.value().type() == simdjson::ondemand::json_type::array) {
                            carr_json = std::string(mf.value().raw_json().value()); is_multi = true;
                        }
                    }
                }
                if (role == "system") { sys_inst = "{\"parts\":[{\"text\":\""+escape_json(cstr)+"\"}]}"; continue; }
                if (!first) contents += ",";

                if (role == "tool") {
                    contents += "{\"role\":\"function\",\"parts\":[{\"functionResponse\":{\"name\":\""
                                + tname + "\",\"response\":{\"result\":\"" + escape_json(cstr) + "\"}}}]}";
                } else if (!tcalls_json.empty()) {
                    contents += "{\"role\":\"model\",\"parts\":[";
                    simdjson::ondemand::parser tp; simdjson::padded_string tps(tcalls_json);
                    simdjson::ondemand::document td = tp.iterate(tps);
                    bool fc = true;
                    for (auto call : td.get_array()) {
                        std::string fn, fa;
                        for (auto ff : call["function"].get_object()) {
                            std::string_view fk = ff.unescaped_key().value();
                            if (fk=="name") fn = std::string(ff.value().get_string().value());
                            else if (fk=="arguments") fa = std::string(ff.value().raw_json().value());
                        }
                        if (!fc) contents += ",";
                        contents += "{\"functionCall\":{\"name\":\""+fn+"\",\"args\":"+fa+"}}";
                        fc = false;
                    }
                    contents += "]}";
                } else if (is_multi) {
                    std::string parts;
                    simdjson::ondemand::parser ap; simdjson::padded_string aps(carr_json);
                    simdjson::ondemand::document ad = ap.iterate(aps);
                    bool fp = true;
                    for (auto item : ad.get_array()) {
                        std::string type, txt, img;
                        for (auto f : item.get_object()) {
                            std::string_view sk = f.unescaped_key().value();
                            if (sk=="type") type = std::string(f.value().get_string().value());
                            else if (sk=="text") txt = std::string(f.value().get_string().value());
                            else if (sk=="image_url") {
                                for (auto ig : f.value().get_object())
                                    if (ig.unescaped_key().value()=="url")
                                        img = std::string(ig.value().get_string().value());
                            }
                        }
                        if (!fp) parts += ",";
                        if (type=="text") {
                            parts += "{\"text\":\""+escape_json(txt)+"\"}";
                        } else if (type=="image_url" && img.rfind("data:",0)==0) {
                            auto semi = img.find(';'), comma = img.find(',');
                            if (semi!=std::string::npos && comma!=std::string::npos) {
                                parts += "{\"inlineData\":{\"mimeType\":\""+img.substr(5,semi-5)
                                         +"\",\"data\":\""+img.substr(comma+1)+"\"}}";
                            }
                        }
                        fp = false;
                    }
                    std::string gr = (role=="assistant")?"model":role;
                    contents += "{\"role\":\""+gr+"\",\"parts\":["+parts+"]}";
                } else {
                    std::string gr = (role=="assistant")?"model":role;
                    contents += "{\"role\":\""+gr+"\",\"parts\":[{\"text\":\""+escape_json(cstr)+"\"}]}";
                }
                first = false;
            }
        }
        contents += "]";

        // Tools
        doc.rewind();
        for (auto field : doc.get_object()) {
            if (field.unescaped_key().value() != "tools") continue;
            tools_json = "[{\"functionDeclarations\":["; bool ft = true;
            for (auto tool : field.value().get_array()) {
                if (!ft) tools_json += ",";
                tools_json += std::string(tool["function"].raw_json().value());
                ft = false;
            }
            tools_json += "]}]";
        }

        std::string payload = "{\"contents\":"+contents;
        if (!sys_inst.empty())   payload += ",\"system_instruction\":"+sys_inst;
        if (!tools_json.empty()) payload += ",\"tools\":"+tools_json;

        std::string gcfg = "{"; bool hcfg = false;
        auto add = [&](const std::string& k, const std::string& v) {
            if (hcfg) { gcfg += ","; }
            gcfg += "\""+k+"\":"+v; 
            hcfg = true;
        };
        if (ctx.temperature >= 0) add("temperature",    std::to_string(ctx.temperature));
        if (ctx.top_p        >= 0) add("topP",           std::to_string(ctx.top_p));
        if (ctx.max_tokens   >= 0) add("maxOutputTokens",std::to_string(ctx.max_tokens));
        if (ctx.is_json_mode)      add("responseMimeType","\"application/json\"");
        gcfg += "}";
        if (hcfg) payload += ",\"generationConfig\":"+gcfg;
        payload += "}";

        thread_local httplib::SSLClient gcli("generativelanguage.googleapis.com");
        gcli.set_connection_timeout(15); gcli.set_read_timeout(30);
        auto res = gcli.Post(("/v1beta/models/"+ctx.actual_model+":generateContent?key="+key).c_str(),
                              payload, "application/json");
        if (!res || res->status != 200) {
            std::cerr << "[GEMINI] Error: " << (res?std::to_string(res->status):"net") << "\n";
            return "";
        }

        std::string text, fn, fa;
        simdjson::ondemand::parser rp; simdjson::padded_string rps(res->body);
        simdjson::ondemand::document rd = rp.iterate(rps);
        for (auto f : rd.get_object()) {
            std::string_view k = f.unescaped_key().value();
            if (k == "candidates") {
                for (auto cand : f.value().get_array())
                    for (auto cf : cand.get_object())
                        if (cf.unescaped_key().value()=="content")
                            for (auto pf : cf.value().get_object())
                                if (pf.unescaped_key().value()=="parts")
                                    for (auto part : pf.value().get_array())
                                        for (auto pp : part.get_object()) {
                                            std::string_view pk = pp.unescaped_key().value();
                                            if (pk=="text") text = std::string(pp.value().get_string().value());
                                            else if (pk=="functionCall")
                                                for (auto fc : pp.value().get_object()) {
                                                    std::string_view fck = fc.unescaped_key().value();
                                                    if (fck=="name") fn = std::string(fc.value().get_string().value());
                                                    else if (fck=="args") fa = std::string(fc.value().raw_json().value());
                                                }
                                        }
            } else if (k == "usageMetadata") {
                for (auto u : f.value().get_object()) {
                    std::string_view uk = u.unescaped_key().value();
                    if      (uk=="promptTokenCount")     pt = u.value().get_int64().value();
                    else if (uk=="candidatesTokenCount") ct = u.value().get_int64().value();
                }
            }
        }
        if (!fn.empty())
            return R"("tool_calls":[{"id":"call_gemini_)" + std::to_string(rand())
                   + R"(","type":"function","function":{"name":")" + fn
                   + R"(","arguments":")" + escape_json(fa) + R"("}}])";
        return R"("content":")" + escape_json(text) + R"(")";
    } catch (...) { std::cerr << "[GEMINI] Exception\n"; return ""; }
}

// ─── OpenAI ───────────────────────────────────────────────────────────────────
std::string execute_openai_call(const std::string& body, const std::string& key,
                                const std::string& model, int& pt, int& ct) {
    std::cout << "🌐 [OPENAI] Calling " << model << "\n";
    try {
        std::string payload = body;
        size_t model_key_pos = payload.find("\"model\"");
        if (model_key_pos != std::string::npos) {
            size_t colon_pos = payload.find(":", model_key_pos);
            size_t val_start = payload.find("\"", colon_pos);
            size_t val_end = payload.find("\"", val_start + 1);
            if (val_start != std::string::npos && val_end != std::string::npos) {
                payload.replace(model_key_pos, val_end - model_key_pos + 1, "\"model\": \"" + model + "\"");
            }
        }

        thread_local httplib::SSLClient cli("api.openai.com");
        cli.set_connection_timeout(15); cli.set_read_timeout(30);
        
        httplib::Headers hdrs = { {"Authorization", "Bearer " + key} };

        auto res = cli.Post("/v1/chat/completions", hdrs, payload, "application/json");
        if (!res || res->status != 200) {
            std::cerr << "[OPENAI] Error: " << (res?std::to_string(res->status)+"\n"+res->body:"net") << "\n";
            return "";
        }

        std::string text;
        simdjson::ondemand::parser p; simdjson::padded_string ps(res->body);
        simdjson::ondemand::document d = p.iterate(ps);
        for (auto f : d.get_object()) {
            std::string_view k = f.unescaped_key().value();
            if (k=="choices") {
                for (auto c : f.value().get_array()) {
                    for (auto cf : c.get_object()) {
                        if (cf.unescaped_key().value()=="message") {
                            for (auto mf : cf.value().get_object()) {
                                if (mf.unescaped_key().value()=="content") {
                                    text = std::string(mf.value().get_string().value());
                                }
                            }
                        }
                    }
                }
            } else if (k=="usage") {
                for (auto u : f.value().get_object()) {
                    std::string_view uk = u.unescaped_key().value();
                    if      (uk=="prompt_tokens")     pt = u.value().get_int64().value();
                    else if (uk=="completion_tokens") ct = u.value().get_int64().value();
                }
            }
        }
        return R"("content":")" + escape_json(text) + R"(")";
    } catch (...) { std::cerr << "[OPENAI] Exception\n"; return ""; }
}

// ─── Anthropic Claude ─────────────────────────────────────────────────────────
std::string execute_anthropic_call(const std::string& body, const std::string& key,
                                   const std::string& model, int& pt, int& ct) {
    std::cout << "🌐 [ANTHROPIC] Calling " << model << "\n";
    try {
        simdjson::ondemand::parser parser;
        simdjson::padded_string pb(body);
        simdjson::ondemand::document doc = parser.iterate(pb);

        std::string sys_text, msgs = "[";
        bool first = true;
        int64_t max_tok = 1024;
        double  temp    = -1.0;

        for (auto field : doc.get_object()) {
            std::string_view k = field.unescaped_key().value();
            if (k=="max_tokens")  { try { max_tok = field.value().get_int64().value(); }  catch(...){} }
            else if (k=="temperature") { try { temp = field.value().get_double().value(); } catch(...){} }
            else if (k=="messages") {
                for (auto msg : field.value().get_array()) {
                    std::string role, content;
                    for (auto mf : msg.get_object()) {
                        std::string_view mk = mf.unescaped_key().value();
                        if (mk=="role") role = std::string(mf.value().get_string().value());
                        else if (mk=="content") {
                            if (mf.value().type()==simdjson::ondemand::json_type::string)
                                content = std::string(mf.value().get_string().value());
                            else if (mf.value().type()==simdjson::ondemand::json_type::array)
                                for (auto part : mf.value().get_array())
                                    for (auto pf : part.get_object())
                                        if (pf.unescaped_key().value()=="text" && content.empty())
                                            content = std::string(pf.value().get_string().value());
                        }
                    }
                    if (role=="system") { sys_text = content; continue; }
                    if (!first) msgs += ",";
                    std::string ar = (role=="assistant")?"assistant":"user";
                    msgs += "{\"role\":\""+ar+"\",\"content\":\""+escape_json(content)+"\"}";
                    first = false;
                }
            }
        }
        msgs += "]";

        std::string payload = "{\"model\":\""+model+"\""
            + ",\"max_tokens\":"+std::to_string(max_tok)
            + ",\"messages\":"+msgs;
        if (!sys_text.empty()) payload += ",\"system\":\""+escape_json(sys_text)+"\"";
        if (temp >= 0)          payload += ",\"temperature\":"+std::to_string(temp);
        payload += "}";

        thread_local httplib::SSLClient cli("api.anthropic.com");
        cli.set_connection_timeout(15); cli.set_read_timeout(30);
        
        httplib::Headers hdrs = {
            {"x-api-key",          key},
            {"anthropic-version",  "2023-06-01"}
        };
        
        auto res = cli.Post("/v1/messages", hdrs, payload, "application/json");
        if (!res || res->status != 200) {
            std::cerr << "[ANTHROPIC] Error: " << (res?std::to_string(res->status)+"\n"+res->body:"net") << "\n";
            return "";
        }

        std::string text;
        simdjson::ondemand::parser rp; simdjson::padded_string rps(res->body);
        simdjson::ondemand::document rd = rp.iterate(rps);
        for (auto f : rd.get_object()) {
            std::string_view k = f.unescaped_key().value();
            if (k=="content") {
                for (auto c : f.value().get_array()) {
                    for (auto cf : c.get_object()) {
                        if (cf.unescaped_key().value()=="text") {
                            text = std::string(cf.value().get_string().value());
                        }
                    }
                }
            } else if (k=="usage") {
                for (auto u : f.value().get_object()) {
                    std::string_view uk = u.unescaped_key().value();
                    if      (uk=="input_tokens")  pt = static_cast<int>(u.value().get_int64().value());
                    else if (uk=="output_tokens") ct = static_cast<int>(u.value().get_int64().value());
                }
            }
        }
        return R"("content":")" + escape_json(text) + R"(")";
    } catch (...) { std::cerr << "[ANTHROPIC] Exception\n"; return ""; }
}

// ─── Gemini Embeddings ────────────────────────────────────────────────────────
std::string execute_embedding_call(const std::string& text, const std::string& key) {
    if (text.empty() || key.empty()) return "";
    thread_local httplib::SSLClient cli("generativelanguage.googleapis.com");
    cli.set_connection_timeout(8); cli.set_read_timeout(15);
    std::string payload =
        R"({"model":"models/text-embedding-004","content":{"parts":[{"text":")"
        + escape_json(text) + R"("}]},"outputDimensionality":768})";
    auto res = cli.Post("/v1beta/models/text-embedding-004:embedContent?key=" + key,
                        payload, "application/json");
    if (!res || res->status != 200) {
        std::cerr << "[EMBED] Failed: " << (res ? std::to_string(res->status) : "net") << "\n";
        return "";
    }
    try {
        simdjson::ondemand::parser p; simdjson::padded_string ps(res->body);
        simdjson::ondemand::document d = p.iterate(ps);
        return std::string(d["embedding"]["values"].raw_json().value());
    } catch (...) { return ""; }
}

// ─── OpenAI DALL-E Image Generation ─────────────────────────────────────────
std::string execute_image_generation(const std::string& prompt,
                                     const std::string& model,
                                     int n,
                                     const std::string& api_key) {
    if (prompt.empty() || api_key.empty()) return "";
    thread_local httplib::SSLClient cli("api.openai.com");
    cli.set_connection_timeout(15); cli.set_read_timeout(60);
    std::string body = "{\"model\":\"" + model + "\","
                       "\"prompt\":\"" + escape_json(prompt) + "\","
                       "\"n\":" + std::to_string(n) + ","
                       "\"size\":\"1024x1024\","
                       "\"response_format\":\"url\"}";
                       
    httplib::Headers hdrs = { {"Authorization", "Bearer " + api_key} };
    
    auto res = cli.Post("/v1/images/generations", hdrs, body, "application/json");
    if (!res || res->status != 200) {
        std::cerr << "[DALLE] Failed: " << (res ? std::to_string(res->status)+"\n"+res->body : "net") << "\n";
        return "";
    }
    try {
        simdjson::ondemand::parser p; simdjson::padded_string ps(res->body);
        simdjson::ondemand::document d = p.iterate(ps);
        return std::string(d["data"].at(0)["url"].get_string().value());
    } catch (...) { return ""; }
}

// ─── Google Gemini Image Generation (Smart Routing) ──────────────────────────
std::string execute_google_image_generation(const std::string& prompt,
                                            const std::string& model,
                                            int n,
                                            const std::string& api_key) {
    if (prompt.empty() || api_key.empty()) return "";
    thread_local httplib::SSLClient cli("generativelanguage.googleapis.com");
    cli.set_connection_timeout(15); cli.set_read_timeout(60);

    // Check if the model is a native Gemini model (like gemini-3-flash-image / Nano Banana 2)
    bool is_gemini = (model.find("gemini") != std::string::npos);
    std::string body, path;

    if (is_gemini) {
        // Latest Native Gemini Structure (generateContent)
        path = "/v1beta/models/" + model + ":generateContent?key=" + api_key;
        body = "{\"contents\":[{\"role\":\"user\",\"parts\":[{\"text\":\"" + escape_json(prompt) + "\"}]}]}";
    } else {
        // Standard Imagen 3 Structure (predict)
        path = "/v1beta/models/" + model + ":predict?key=" + api_key;
        body = "{\"instances\":[{\"prompt\":\"" + escape_json(prompt) + "\"}],\"parameters\":{\"sampleCount\":" + std::to_string(n) + "}}";
    }

    auto res = cli.Post(path.c_str(), body, "application/json");
    
    if (!res || res->status != 200) {
        std::cerr << "[GOOGLE IMG] Failed: " << (res ? std::to_string(res->status)+"\n"+res->body : "net") << "\n";
        return "";
    }
    
    try {
        simdjson::ondemand::parser p; simdjson::padded_string ps(res->body);
        simdjson::ondemand::document d = p.iterate(ps);
        std::string b64, mime = "image/jpeg";

        if (is_gemini) {
            // Parse Native Gemini Response (inlineData)
            for (auto cand : d["candidates"].get_array()) {
                for (auto part : cand["content"]["parts"].get_array()) {
                    for (auto pf : part.get_object()) {
                        if (pf.unescaped_key().value() == "inlineData") {
                            for (auto idf : pf.value().get_object()) {
                                std::string_view idk = idf.unescaped_key().value();
                                if (idk == "mimeType") mime = std::string(idf.value().get_string().value());
                                else if (idk == "data") b64 = std::string(idf.value().get_string().value());
                            }
                        }
                    }
                }
            }
        } else {
            // Parse Standard Imagen Response
            for (auto pred : d["predictions"].get_array()) {
                for (auto pf : pred.get_object()) {
                    std::string_view k = pf.unescaped_key().value();
                    if (k == "mimeType") mime = std::string(pf.value().get_string().value());
                    else if (k == "bytesBase64Encoded" || k == "bytesBase64") 
                        b64 = std::string(pf.value().get_string().value());
                }
                break; // Just grab the first prediction
            }
        }
        
        if (b64.empty()) return "";
        return "data:" + mime + ";base64," + b64;
    } catch (...) { return ""; }
}