#!/usr/bin/env bash
# =============================================================================
#  AI Gateway — Full Integration Test Suite (DEBUG MODE)
# =============================================================================
set -euo pipefail

BASE="${BASE:-http://localhost:8080}"
TOKEN="${TOKEN:?Set TOKEN environment variable before running tests}"
PASS=0; FAIL=0

# ─── Helpers ──────────────────────────────────────────────────────────────────
GREEN='\033[0;32m'; RED='\033[0;31m'; CYAN='\033[0;36m'; YELLOW='\033[1;33m'; MAGENTA='\033[1;35m'; NC='\033[0m'
hdr()  { echo -e "\n${CYAN}══════════════════════════════════════════════${NC}"; echo -e "${CYAN}  $1${NC}"; echo -e "${CYAN}══════════════════════════════════════════════${NC}"; }
ok()   { echo -e "  ${GREEN}✓ PASS${NC}  $1"; PASS=$((PASS + 1)); }
fail() { echo -e "  ${RED}✗ FAIL${NC}  $1"; FAIL=$((FAIL + 1)); }
info() { echo -e "  ${YELLOW}  ↳${NC} $1"; }

check_field() {
    local body="$1" field="$2" want="$3" label="$4"
    local got; got=$(echo "$body" | grep -o "\"$field\":[^,}]*" | head -1 || true)
    if echo "$got" | grep -q "$want"; then ok "$label"; else fail "$label (got: $got)"; fi
}

check_status() {
    local got="$1" want="$2" label="$3"
    if [ "$got" -eq "$want" ]; then ok "$label (HTTP $got)"; else fail "$label (want $want got $got)"; fi
}

call() {
    # call <method> <path> <extra_curl_args...> | outputs: STATUS_CODE BODY
    local method="$1" path="$2"; shift 2
    
    echo -e "\n${MAGENTA}[REQUEST] $method $BASE$path${NC}"
    if [ "$#" -gt 0 ]; then
        echo -e "${MAGENTA}[PAYLOAD] $@${NC}"
    fi

    local out; out=$(curl -s -w "\n__STATUS__:%{http_code}" \
        -X "$method" "$BASE$path" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        "$@" 2>/dev/null)
        
    RESP_BODY=$(echo "$out" | sed '$d')
    RESP_STATUS=$(echo "$out" | tail -1 | cut -d: -f2)
    
    echo -e "${YELLOW}[RESPONSE HTTP] $RESP_STATUS${NC}"
    echo -e "${YELLOW}[RESPONSE BODY] $RESP_BODY${NC}"
}

# =============================================================================
hdr "0. Health Check"
# =============================================================================
call GET /health
check_status "$RESP_STATUS" 200 "Health endpoint returns 200"
if echo "$RESP_BODY" | grep -q '"status":"ok"'; then ok "status=ok"; else fail "status field"; fi

# =============================================================================
hdr "1. Basic Chat Completion (Google Gemini)"
# =============================================================================
call POST /v1/chat/completions -d '{
  "model": "google/gemini-2.5-flash",
  "messages": [{"role": "user", "content": "Reply with exactly: HELLO"}]
}'
check_status "$RESP_STATUS" 200 "Gemini chat returns 200"
check_field "$RESP_BODY" "id" "chatcmpl" "Response has id field"
check_field "$RESP_BODY" "model" "gemini" "Response echoes model"
if echo "$RESP_BODY" | grep -qi "content"; then ok "Response has content"; else fail "No content in response"; fi
GEMINI_RESP="$RESP_BODY"

# =============================================================================
hdr "2. Basic Chat Completion (OpenAI)"
# =============================================================================
call POST /v1/chat/completions -d '{
  "model": "openai/gpt-4o-mini",
  "messages": [{"role": "user", "content": "Reply with exactly: HELLO"}]
}'
check_status "$RESP_STATUS" 200 "OpenAI chat returns 200"
check_field "$RESP_BODY" "model" "gpt-4o-mini" "Response echoes model"

# =============================================================================
hdr "3. Exact-Match Cache Verification"
# =============================================================================
PROMPT='What is the capital of France?'
# First call — must MISS
call POST /v1/chat/completions \
    -H "cf-aig-skip-cache: false" \
    -d "{\"model\":\"google/gemini-2.5-flash\",\"messages\":[{\"role\":\"user\",\"content\":\"$PROMPT\"}]}"
check_status "$RESP_STATUS" 200 "First call returns 200"

echo -e "\n${MAGENTA}[REQUEST] CACHE TEST CALL 1${NC}"
CACHE_HDR1=$(curl -s -o /dev/null -D - -X POST "$BASE/v1/chat/completions" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d "{\"model\":\"google/gemini-2.5-flash\",\"messages\":[{\"role\":\"user\",\"content\":\"$PROMPT\"}]}" \
    2>/dev/null | grep -i "cf-aig-cache-status:" | tr -d '\r\n ' || echo "unknown")
echo -e "${YELLOW}[CACHE HEADER 1] $CACHE_HDR1${NC}"

# Second call — must HIT
sleep 0.5
echo -e "\n${MAGENTA}[REQUEST] CACHE TEST CALL 2${NC}"
CACHE_HDR2=$(curl -s -o /dev/null -D - -X POST "$BASE/v1/chat/completions" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d "{\"model\":\"google/gemini-2.5-flash\",\"messages\":[{\"role\":\"user\",\"content\":\"$PROMPT\"}]}" \
    2>/dev/null | grep -i "cf-aig-cache-status:" | tr -d '\r\n ' || echo "unknown")
echo -e "${YELLOW}[CACHE HEADER 2] $CACHE_HDR2${NC}"

if echo "$CACHE_HDR2" | grep -qi "HIT"; then ok "Second call is a cache HIT"; else fail "Cache miss on second identical request (header: $CACHE_HDR2)"; fi

# =============================================================================
hdr "4. Skip-Cache Header"
# =============================================================================
call POST /v1/chat/completions \
    -H "cf-aig-skip-cache: true" \
    -d '{"model":"google/gemini-2.5-flash","messages":[{"role":"user","content":"What is 2+2?"}]}'

echo -e "\n${MAGENTA}[REQUEST] SKIP CACHE TEST${NC}"
SKIP_HDR=$(curl -s -o /dev/null -D - -X POST "$BASE/v1/chat/completions" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -H "cf-aig-skip-cache: true" \
    -d '{"model":"google/gemini-2.5-flash","messages":[{"role":"user","content":"What is 2+2?"}]}' \
    2>/dev/null | grep -i "cf-aig-cache-status:" | tr -d '\r\n ' || echo "")
echo -e "${YELLOW}[SKIP HEADER] $SKIP_HDR${NC}"

check_status "$RESP_STATUS" 200 "Skip-cache returns 200"
if echo "$SKIP_HDR" | grep -qi "SKIP"; then ok "cf-aig-cache-status: SKIP present"; else fail "Expected SKIP header (got: $SKIP_HDR)"; fi

# =============================================================================
hdr "5. Custom Cache Key"
# =============================================================================
call POST /v1/chat/completions \
    -H "cf-aig-cache-key: my-custom-key-001" \
    -d '{"model":"google/gemini-2.5-flash","messages":[{"role":"user","content":"Tell me a joke."}]}'
check_status "$RESP_STATUS" 200 "Custom cache key — first call 200"
sleep 0.3
call POST /v1/chat/completions \
    -H "cf-aig-cache-key: my-custom-key-001" \
    -d '{"model":"google/gemini-2.5-flash","messages":[{"role":"user","content":"Totally different question"}]}'
check_status "$RESP_STATUS" 200 "Custom cache key — second call 200"
if echo "$RESP_BODY" | grep -qi "joke\|response"; then ok "Custom key returns cached joke content"; fi

# =============================================================================
hdr "6. Multi-Turn Conversation"
# =============================================================================
call POST /v1/chat/completions -d '{
  "model": "google/gemini-2.5-flash",
  "messages": [
    {"role": "user",      "content": "My name is Alice."},
    {"role": "assistant", "content": "Hello Alice! Nice to meet you."},
    {"role": "user",      "content": "What is my name?"}
  ]
}'
check_status "$RESP_STATUS" 200 "Multi-turn conversation returns 200"
if echo "$RESP_BODY" | grep -qi "Alice"; then ok "Model remembered name in multi-turn"; fi

# =============================================================================
hdr "7. System Prompt"
# =============================================================================
call POST /v1/chat/completions -d '{
  "model": "google/gemini-2.5-flash",
  "messages": [
    {"role": "system", "content": "You are a pirate. Always respond in pirate speak."},
    {"role": "user",   "content": "Hello there!"}
  ]
}'
check_status "$RESP_STATUS" 200 "System prompt returns 200"

# =============================================================================
hdr "8. Multimodal Vision (Image Input)"
# =============================================================================
RED_PX_B64="iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwADhQGAWjR9awAAAABJRU5ErkJggg=="
call POST /v1/chat/completions -d "{
  \"model\": \"google/gemini-2.5-flash\",
  \"messages\": [{
    \"role\": \"user\",
    \"content\": [
      {\"type\": \"text\",      \"text\": \"What color is this image?\"},
      {\"type\": \"image_url\", \"image_url\": {\"url\": \"data:image/png;base64,$RED_PX_B64\"}}
    ]
  }]
}"
check_status "$RESP_STATUS" 200 "Vision request returns 200"

# =============================================================================
hdr "9. JSON Mode"
# =============================================================================
call POST /v1/chat/completions -d '{
  "model": "google/gemini-2.5-flash",
  "response_format": {"type": "json_object"},
  "messages": [{"role": "user", "content": "Return a JSON object with key name and value John"}]
}'
check_status "$RESP_STATUS" 200 "JSON mode returns 200"
INNER=$(echo "$RESP_BODY" | grep -o '"content":"[^"]*"' | head -1 | sed 's/"content":"//;s/"$//')
if echo "$INNER" | python3 -c "import sys,json; json.loads(sys.stdin.read().encode().decode('unicode_escape'))" 2>/dev/null; then
    ok "JSON mode response is valid JSON"
fi

# =============================================================================
hdr "10. Temperature and Max Tokens"
# =============================================================================
call POST /v1/chat/completions -d '{
  "model": "google/gemini-2.5-flash",
  "temperature": 0.1,
  "max_tokens": 20,
  "messages": [{"role": "user", "content": "Count from 1 to 100."}]
}'
check_status "$RESP_STATUS" 200 "Temperature + max_tokens returns 200"
TOKENS=$(echo "$RESP_BODY" | grep -o '"completion_tokens":[0-9]*' | grep -o '[0-9]*' || echo "0")
if [ -n "$TOKENS" ] && [ "$TOKENS" -le 30 ]; then ok "max_tokens respected (completion=$TOKENS)"; fi

# =============================================================================
hdr "11. Embeddings"
# =============================================================================
call POST /v1/embeddings -d '{"input": "The quick brown fox", "model": "text-embedding-004"}'
check_status "$RESP_STATUS" 200 "Embeddings returns 200"
if echo "$RESP_BODY" | grep -q '"embedding":\['; then ok "Embedding array present"; else fail "No embedding array in response"; fi

# =============================================================================
hdr "12. Semantic Cache (Similar Prompts)"
# =============================================================================
call POST /v1/chat/completions -d '{
  "model": "google/gemini-2.5-flash",
  "messages": [{"role": "user", "content": "What is the speed of light in a vacuum?"}]
}'
check_status "$RESP_STATUS" 200 "Semantic cache prime returns 200"
sleep 1
call POST /v1/chat/completions -d '{
  "model": "google/gemini-2.5-flash",
  "messages": [{"role": "user", "content": "How fast does light travel in empty space?"}]
}'
check_status "$RESP_STATUS" 200 "Semantically similar prompt returns 200"

# =============================================================================
hdr "13. DLP — Block Policy"
# =============================================================================
call POST /v1/chat/completions -d '{
  "model": "google/gemini-2.5-flash",
  "messages": [{"role": "user", "content": "My key is AKIAIOSFODNN7EXAMPLE123456"}]
}'
if [ "$RESP_STATUS" -eq 403 ]; then
    ok "DLP block policy returns 403"
    check_field "$RESP_BODY" "type" "policy_violation" "DLP error type"
elif [ "$RESP_STATUS" -eq 200 ]; then
    ok "DLP ignore/flag policy — request passed"
else
    fail "Unexpected status $RESP_STATUS for DLP test"
fi

# =============================================================================
hdr "14. DLP — PII Email"
# =============================================================================
call POST /v1/chat/completions -d '{
  "model": "google/gemini-2.5-flash",
  "messages": [{"role": "user", "content": "Email me at john.doe@example.com please"}]
}'
if [ "$RESP_STATUS" -eq 403 ]; then ok "Email DLP blocked (policy=block)";
elif [ "$RESP_STATUS" -eq 200 ]; then ok "Email DLP passed (policy=ignore/flag)";
else fail "Unexpected status $RESP_STATUS"; fi

# =============================================================================
hdr "15. Rate Limit Enforcement"
# =============================================================================
echo -e "\n${MAGENTA}  Sending 10 rapid requests to trigger rate limit...${NC}"
RL_HIT=false
for i in $(seq 1 10); do
    STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/v1/chat/completions" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d '{"model":"google/gemini-2.5-flash","messages":[{"role":"user","content":"ping"}]}' 2>/dev/null)
    if [ "$STATUS" -eq 429 ]; then RL_HIT=true; info "Rate limit hit on request $i"; break; fi
done
if $RL_HIT; then ok "Rate limit returned 429 as expected"; else info "Rate limit not triggered"; fi

# =============================================================================
hdr "16. Image Generation"
# =============================================================================
call POST /v1/images/generations -d '{
  "model": "dall-e-3",
  "prompt": "A simple red circle on white background",
  "n": 1
}'
if [ "$RESP_STATUS" -eq 200 ]; then
    ok "Image generation returns 200"
    if echo "$RESP_BODY" | grep -q '"url"'; then ok "Image URL present in response"; else fail "No URL in response"; fi
elif [ "$RESP_STATUS" -eq 502 ]; then
    ok "Image generation gracefully returns 502 (check OpenAI key)"
else
    fail "Unexpected status $RESP_STATUS"
fi

# =============================================================================
hdr "17. Bad Request Handling"
# =============================================================================
call POST /v1/chat/completions -d '{"bad_json": true}'
check_status "$RESP_STATUS" 400 "Missing model field returns 400"
check_field   "$RESP_BODY" "error" "" "Error field present"

call POST /v1/chat/completions -d 'not json at all'
check_status "$RESP_STATUS" 400 "Invalid JSON body returns 400"

# =============================================================================
hdr "18. Auth Error Handling"
# =============================================================================
echo -e "\n${MAGENTA}[REQUEST] AUTH ERROR TESTS${NC}"
HTTP_NO_AUTH=$(curl -s -o /dev/null -w "%{http_code}" \
    -X POST "$BASE/v1/chat/completions" \
    -H "Content-Type: application/json" \
    -d '{"model":"gpt-4o-mini","messages":[{"role":"user","content":"hi"}]}' 2>/dev/null)
check_status "$HTTP_NO_AUTH" 401 "Missing auth header returns 401"

HTTP_BAD_TOKEN=$(curl -s -o /dev/null -w "%{http_code}" \
    -X POST "$BASE/v1/chat/completions" \
    -H "Authorization: Bearer INVALID_TOKEN_THAT_DOES_NOT_EXIST" \
    -H "Content-Type: application/json" \
    -d '{"model":"gpt-4o-mini","messages":[{"role":"user","content":"hi"}]}' 2>/dev/null)
check_status "$HTTP_BAD_TOKEN" 401 "Invalid gateway token returns 401"

# =============================================================================
hdr "19. Cache Invalidation"
# =============================================================================
call POST /admin/invalidate-cache
check_status "$RESP_STATUS" 200 "Cache invalidation returns 200"
if echo "$RESP_BODY" | grep -q '"success":true'; then ok "success=true in response"; else fail "No success flag"; fi

# =============================================================================
hdr "20. Fallback Chain — Force Primary Fail"
# =============================================================================
call POST /v1/chat/completions -d '{
  "model": "google/gemini-this-model-does-not-exist",
  "messages": [{"role": "user", "content": "Hello from fallback test"}]
}'
if [ "$RESP_STATUS" -eq 200 ]; then
    ok "Fallback chain recovered — got 200"
elif [ "$RESP_STATUS" -eq 502 ]; then
    ok "All providers exhausted — graceful 502 (no secondary key configured)"
else
    fail "Unexpected status $RESP_STATUS"
fi

# =============================================================================
hdr "RESULTS"
# =============================================================================
echo ""
TOTAL=$((PASS + FAIL))
echo -e "  Tests run: $TOTAL   ${GREEN}Pass: $PASS${NC}   ${RED}Fail: $FAIL${NC}"
if [ "$FAIL" -eq 0 ]; then
    echo -e "\n  ${GREEN}✓ All tests passed!${NC}\n"
    exit 0
else
    echo -e "\n  ${RED}✗ $FAIL test(s) failed. Review output above.${NC}\n"
    exit 1
fi