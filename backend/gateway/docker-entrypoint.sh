#!/bin/bash
set -e

# Validate required env vars
for var in SUPABASE_URL SUPABASE_ANON_KEY REDIS_URL; do
    if [ -z "${!var:-}" ]; then
        echo "ERROR: Required env var $var is not set." >&2
        exit 1
    fi
done

# Write .env for the C++ processes
cat > /app/.env << ENVFILE
REDIS_URL=${REDIS_URL}
SUPABASE_URL=${SUPABASE_URL}
SUPABASE_ANON_KEY=${SUPABASE_ANON_KEY}
GATEWAY_INTERNAL_GEMINI_KEY=${GATEWAY_INTERNAL_GEMINI_KEY:-}
ENVFILE

echo "[BOOT] Starting rate limiter on :50051..."
/app/rate_limiter_server &
RLPID=$!

# Wait up to 5s for gRPC to be ready
for i in $(seq 1 10); do
    sleep 0.5
    kill -0 $RLPID 2>/dev/null && { echo "[BOOT] Rate limiter ready (pid $RLPID)"; break; }
    echo "[BOOT] Waiting for rate limiter... ($i)"
done

echo "[BOOT] Starting AI Gateway on :8080..."
export RATE_LIMITER_URL="http://127.0.0.1:50051" 
exec /app/gateway
