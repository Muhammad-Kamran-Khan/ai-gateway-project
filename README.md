# AI Gateway
 
An OpenAI-compatible API gateway for large language model providers. Send requests to OpenAI, Google Gemini, and Anthropic Claude through a single endpoint, with provider fallback, two-level response caching, data-loss prevention (DLP), plan-based rate limiting, and usage analytics. A web dashboard lets you configure and monitor each gateway.
 
The repository contains two applications:
 
| Component | Description | Location |
|---|---|---|
| **Gateway** | C++17 request-processing service (Drogon) with a gRPC rate limiter | `backend/gateway/` |
| **Dashboard** | Next.js control panel for configuration, analytics, and billing | `frontend/` |
 
## Contents
 
- [Features](#features)
- [Architecture](#architecture)
- [Technology stack](#technology-stack)
- [Getting started](#getting-started)
- [Usage](#usage)
- [Configuration](#configuration)
- [Deployment](#deployment)
- [Testing](#testing)
- [Known limitations](#known-limitations)
- [Project structure](#project-structure)
 
## Features
 
### Gateway
 
- **Unified model access.** Accepts OpenAI-style chat-completion requests and routes them to OpenAI, Google Gemini, or Anthropic Claude through provider-specific adapters.
- **Ordered fallback chains.** Runs the configured providers in sequence and moves to the next one when a provider fails. Image generation supports an ordered provider/model chain as well.
- **Two-level response caching.** Checks an exact-match Redis cache first, then an embedding-based semantic cache. Cache hits return a standard chat-completion response and report their status in a response header.
- **Request-level DLP.** Scans incoming prompts across ten categories, including API credentials, cloud tokens, payment-card-like values, and email addresses. Each category can be set to ignore, flag, or block.
- **Plan-based rate limiting.** A dedicated gRPC rate-limiter service enforces per-plan quotas using a Redis sliding window.
- **Usage analytics.** Records provider, model, latency, HTTP status, token counts, cache result, and DLP outcome. Logs are queued and written in batches, so API calls do not wait on database writes.
- **Streaming.** Supports Server-Sent Events for requests with `"stream": true`.
- **Operations endpoints.** Health check and token-scoped configuration-cache invalidation.
 
### Dashboard
 
- **Analytics overview.** Request count, token usage, cache-hit rate, DLP blocks, a seven-day token chart, provider distribution, and HTTP status breakdown.
- **Request logs.** Timestamp, provider and model, tokens, latency, cache status, HTTP status, and DLP action for recent requests.
- **Fallback chain builder.** Separate text and image chains with drag-and-drop ordering, built-in or custom model names, and one-click save.
- **DLP policies.** Per-category prompt and response actions (available on paid plans).
- **Settings.** Provider API keys, cache toggle and TTL, and log collection.
- **Gateway token.** View a masked token and copy it to the clipboard.
- **Authentication.** Email and password sign-up and sign-in, powered by Supabase Auth.
- **Billing.** Stripe subscription checkout, customer billing portal, and webhook handling.
- **Theming.** System, light, and dark modes.
 
## Architecture
 
```text
 Client / OpenAI SDK
        |   Authorization: Bearer <gateway-token>
        v
 +-------------------------------+
 | Gateway (C++ / Drogon) :8080  |-----> OpenAI / Gemini / Anthropic
 |                               |
 |  1. Resolve gateway config    |
 |  2. Check plan quota          |-----> Rate limiter (gRPC) :50051 --> Redis
 |  3. Scan prompt (DLP)         |
 |  4. Exact + semantic cache    |-----> Redis Stack
 |  5. Run provider chain        |
 |  6. Queue usage analytics     |-----> Supabase (REST / Postgres)
 +-------------------------------+
 
 +-------------------------------+
 | Dashboard (Next.js) :3000     |-----> Supabase (Auth / Postgres)
 +-------------------------------+
```
 
### Request lifecycle
 
1. A client sends an OpenAI-style request with its gateway token in the `Authorization` header.
2. The gateway loads the gateway configuration from an in-process LRU cache, then Redis (60-second TTL), then Supabase.
3. The rate limiter checks the token's plan quota.
4. The DLP engine scans the prompt. Depending on policy, the request is allowed, flagged for logging, or rejected with HTTP 403.
5. For eligible requests, the gateway checks the exact cache and then the semantic cache. On a miss, it runs the configured provider chain.
6. Request metadata is queued and flushed in batches to a Redis Stream and Supabase.
 
## Technology stack
 
| Area | Technologies |
|---|---|
| Gateway server | C++17, Drogon |
| JSON and HTTP clients | simdjson, cpp-httplib (OpenSSL) |
| Caching | Redis Stack (RediSearch), hiredis, bounded in-process LRU |
| Rate limiting | gRPC, Protocol Buffers, Redis sorted sets, Lua |
| Build and packaging | CMake, Docker, Docker Compose |
| Dashboard | Next.js 15, React 19, TypeScript, Tailwind CSS 4 |
| Dashboard UI | Recharts, Lucide React, Motion, next-themes |
| Auth and data | Supabase Auth and Postgres, `@supabase/ssr` |
| Billing | Stripe |
 
## Getting started
 
### Prerequisites
 
- A [Supabase](https://supabase.com) project
- [Docker](https://docs.docker.com/get-docker/) with the Compose plugin
- [Node.js](https://nodejs.org) 20 or later and npm
- An API key for at least one provider:
  - **OpenAI** for OpenAI chat models and DALL-E image generation
  - **Google** for Gemini chat, embeddings, and image generation
  - **Anthropic** for Claude chat models
 
Redis Stack is started by the included Docker Compose file; no separate installation is needed for local use.
 
### 1. Clone the repository
 
```bash
git clone https://github.com/Muhammad-Kamran-Khan/ai-gateway-project.git
cd ai-gateway-project
```
 
The commands in the following steps are run from the repository root.
 
### 2. Prepare the database
 
The gateway and dashboard share one Supabase project. Create the following objects using the SQL in `backend/gateway/db.schema`:
 
| Object | Purpose |
|---|---|
| `gateways` | Gateway owner, name, `gateway_token`, provider `api_keys` (JSONB), cache settings, log-collection flag, and `plan_type` |
| `gateway_dlp_policies` | One policy per gateway and category, with `prompt_action`, `response_action`, and `is_enabled` |
| `gateway_fallback_chains` | One active JSONB chain per gateway and modality (`text` or `image`) |
| `gateway_logs` | Request ID, provider, model, duration, HTTP status, cache result, token counts, DLP action, and timestamp |
| `gateway_plan` (enum) | `free`, `basic`, `premium` |
| `dlp_action` (enum) | `ignore`, `flag`, `block` |
 
Enable Row Level Security on these tables and add policies so that signed-in users can access only their own gateways, policies, chains, and logs.
 
### 3. Create a gateway
 
Each gateway is a row in the `gateways` table. Create a user through the dashboard sign-up page (or the Supabase Auth dashboard), then insert a gateway row for that user's Auth UUID with:
 
- a unique gateway token in the form `gtw_<random-string>` (for example, `gtw_` followed by the output of `openssl rand -hex 24`)
- a name
- an `api_keys` JSON object, for example `{"openai": "", "google": "", "anthropic": ""}`
 
Provider keys can be added or changed later from the dashboard's **Settings** page. Gateway rows are not created automatically on sign-up.
 
### 4. Run the gateway
 
```bash
cd backend/gateway
cp env.example .env
```
 
Edit `.env`:
 
```dotenv
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
GATEWAY_INTERNAL_GEMINI_KEY=YOUR_GEMINI_KEY   # optional
```
 
Build and start the stack:
 
```bash
docker compose up --build
```
 
Verify that it is running:
 
```bash
curl http://localhost:8080/health
```
 
The response reports service status, Redis connectivity, and in-process cache usage. If `"redis"` is `false`, check the Redis container and gateway logs, since caching and rate limiting will be unavailable:
 
```bash
docker compose logs -f gateway redis
```
 
The gateway listens on port `8080`. The gRPC rate limiter runs inside the gateway container on port `50051` and does not need to be exposed.
 
### 5. Run the dashboard
 
In a new terminal, from the repository root:
 
```bash
cd frontend
npm ci
```
 
Create `.env.local`:
 
```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
NEXT_PUBLIC_SITE_URL=http://localhost:3000
GATEWAY_BASE_URL=http://localhost:8080
 
# Optional: Stripe billing
STRIPE_SECRET_KEY=YOUR_STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET=YOUR_STRIPE_WEBHOOK_SECRET
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
```
 
Start the development server:
 
```bash
npm run dev
```
 
Open [http://localhost:3000](http://localhost:3000) and sign in. For a production build, run `npm run build` followed by `npm run start`.
 
### 6. Send your first request
 
```bash
curl http://localhost:8080/v1/chat/completions \
  -H "Authorization: Bearer $GATEWAY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "google/gemini-2.5-flash",
    "messages": [
      {"role": "user", "content": "Explain how a hash table works."}
    ]
  }'
```
 
The request appears in the dashboard's **Request Logs** once the next log batch is flushed.
 
## Usage
 
All protected endpoints require the gateway token as a Bearer token:
 
```http
Authorization: Bearer gtw_YOUR_GATEWAY_TOKEN
Content-Type: application/json
```
 
### Endpoints
 
| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/v1/chat/completions` | Gateway token | Chat completions with provider routing, fallback, DLP, caching, and streaming |
| `POST` | `/v1/embeddings` | Gateway token | Text embeddings via Google `text-embedding-004` |
| `POST` | `/v1/images/generations` | Gateway token | Image generation through the configured OpenAI or Google provider options |
| `POST` | `/admin/invalidate-cache` | Gateway token | Clears the token's cached gateway configuration |
| `GET` | `/health` | None | Service, Redis, and cache health |
 
### Model names
 
Use a provider prefix to choose the provider explicitly:
 
| Prefix | Provider | Example |
|---|---|---|
| `openai/` | OpenAI | `openai/gpt-4o-mini` |
| `google/` | Google Gemini | `google/gemini-2.5-flash` |
| `anthropic/` | Anthropic | `anthropic/claude-3-haiku-20240307` |
 
Without a prefix, names containing `gemini` are routed to Google and all others to OpenAI.
 
### OpenAI SDK
 
The gateway can be used as a drop-in base URL for any OpenAI-compatible client:
 
```javascript
import OpenAI from "openai";
 
const client = new OpenAI({
  baseURL: "https://YOUR_GATEWAY_URL/v1",
  apiKey: process.env.GATEWAY_TOKEN,
});
 
const completion = await client.chat.completions.create({
  model: "anthropic/claude-3-haiku-20240307",
  messages: [{ role: "user", content: "Hello from the gateway" }],
});
 
console.log(completion.choices[0].message.content);
```
 
### Caching
 
| Request header | Behavior |
|---|---|
| `cf-aig-skip-cache: true` | Skip cache lookup and storage for this request |
| `cf-aig-cache-key: <key>` | Use a custom exact-cache key instead of the generated one |
 
Every response includes a `cf-aig-cache-status` header with the value `HIT`, `MISS`, or `SKIP`.
 
The semantic cache uses 768-dimensional Google embeddings with a RediSearch nearest-neighbor lookup and requires a matching model name. Caching applies only to simple requests. The following are never cached: streaming requests, messages containing images, JSON-mode requests, multi-message conversations, prompts that matched a DLP rule, and prompts outside the configured length range.
 
### DLP actions
 
Each detection category in the dashboard can be set to one of:
 
| Action | Effect |
|---|---|
| `ignore` | The prompt is processed normally |
| `flag` | The prompt is processed and the detected category is recorded in the logs |
| `block` | The request is rejected with HTTP 403 |
 
## Configuration
 
### Gateway
 
| Variable | Required | Description |
|---|:---:|---|
| `SUPABASE_URL` | Yes | Supabase project URL |
| `SUPABASE_ANON_KEY` | Yes | Key used for the gateway's Supabase REST requests |
| `REDIS_URL` | Yes | Redis connection URL (`redis://`, `rediss://`, or `tcp://`). Set automatically by Docker Compose |
| `GATEWAY_INTERNAL_GEMINI_KEY` | No | Shared Gemini key for cache embeddings and the embeddings endpoint. Falls back to the gateway's own Google key |
| `RATE_LIMITER_URL` | No | gRPC address of the rate limiter. Defaults to `localhost:50051` |
 
### Dashboard
 
| Variable | Required | Description |
|---|:---:|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anon (public) key |
| `NEXT_PUBLIC_SITE_URL` | Yes | Public URL of the dashboard, used for Stripe return URLs |
| `GATEWAY_BASE_URL` | Yes | Public HTTPS origin of your gateway, used for cache invalidation |
| `STRIPE_SECRET_KEY` | Billing | Stripe secret key |
| `STRIPE_WEBHOOK_SECRET` | Billing | Stripe webhook signing secret |
| `SUPABASE_SERVICE_ROLE_KEY` | Billing | Supabase service-role key used by the Stripe webhook |
 
Provider API keys are stored per gateway in the `gateways.api_keys` column and managed from the dashboard.
 
> `NEXT_PUBLIC_*` variables are exposed to the browser. Never give a secret key (Stripe, service role) that prefix, and never commit `.env` files.
 
## Deployment
 
The gateway and dashboard are deployed as separate services from this repository and share the same Supabase project.
 
### Gateway
 
The gateway is a long-running service and needs a host that supports Docker containers, such as Render or a Linux VPS. Serverless function platforms are not suitable.
 
1. Provide a Redis Stack instance with RediSearch support. With Docker Compose this is included; on a managed platform, set `REDIS_URL` to your instance.
2. Set `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and optionally `GATEWAY_INTERNAL_GEMINI_KEY`.
3. Build from `backend/gateway/Dockerfile` (on Render, set the service's root directory to `backend/gateway`), or on a VPS run:
 
```bash
cd backend/gateway
docker compose up --build -d
```
 
4. Put the service behind HTTPS. For example, with Caddy:
 
```caddyfile
api.example.com {
    reverse_proxy 127.0.0.1:8080
}
```
 
Production checklist:
 
- Do not expose Redis (`6379`, `8001`) or the gRPC port (`50051`) to the internet. Remove the `ports` entries for `redis` in `docker-compose.yml` and bind the gateway to `127.0.0.1:8080` when using a reverse proxy.
- Keep the `redis_data` volume so cached data survives container replacement.
- Restrict the gateway's wildcard CORS policy to your own origins.
- Review Supabase RLS policies, secrets management, backups, and monitoring.
 
### Dashboard
 
The dashboard is a standard Next.js application. To deploy on [Vercel](https://vercel.com):
 
1. Import this repository and set the project's **Root Directory** to `frontend`.
2. Add the environment variables listed in [Configuration](#dashboard), setting `NEXT_PUBLIC_SITE_URL` to your dashboard URL and `GATEWAY_BASE_URL` to your gateway URL.
3. Deploy. The default Next.js build settings (`npm ci`, `npm run build`) apply.
4. In Supabase, open **Authentication → URL Configuration** and add your dashboard URL to the site URL and allowed redirect URLs.
5. If you use billing, create a Stripe webhook pointing to `https://YOUR_DASHBOARD_URL/api/stripe/webhook` and replace the Stripe Price ID in the pricing and billing components with one from your own Stripe account.
 
### Verify the deployment
 
```bash
# Gateway health
curl https://YOUR_GATEWAY_URL/health
 
# Authenticated request
curl https://YOUR_GATEWAY_URL/v1/chat/completions \
  -H "Authorization: Bearer $GATEWAY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"model":"google/gemini-2.5-flash","messages":[{"role":"user","content":"Hello"}]}'
```
 
Then sign in to the dashboard and confirm that the request appears in the logs.
 
## Testing
 
`backend/gateway/test_gateway.sh` is a curl-based integration suite covering health checks, chat completions across providers, exact and semantic caching, cache bypass and custom keys, multi-turn and system prompts, image input, JSON mode, embeddings, DLP outcomes, rate limiting, image generation, error handling, cache invalidation, and fallback behavior.
 
```bash
cd backend/gateway
BASE=http://localhost:8080 TOKEN="$GATEWAY_TOKEN" bash test_gateway.sh
```
 
The suite runs against a live gateway and depends on Redis, Supabase, a provisioned gateway, valid provider keys, and provider model availability.
 
## Known limitations
 
- **DLP** scans prompts only. The `response_action` setting is stored but not yet enforced on model responses.
- **Fallback chain nodes** store `timeout_ms` and temperature, but neither is currently applied. Upstream requests use fixed timeouts.
- **Rate limits** follow fixed plan tiers: free 15 requests/minute, basic 100, premium 1,000. The per-gateway rate-limit field in settings is not enforced. If Redis or the rate limiter is unreachable, requests are allowed through.
- **Log storage** keeps request metadata and usage fields. Prompt and response text is not written to the database.
- **Cache invalidation** clears the gateway configuration cache, not exact-match or semantic response-cache entries.
- **Provider keys** are stored as plain JSON in `gateways.api_keys`. Protect them with strict RLS policies and server-side access controls.
- **Password reset** emails link to `/reset-password`, which is not yet implemented in the dashboard.
 
## Project structure
 
```text
ai-gateway/
├── README.md
├── .gitignore
├── frontend/                 # Next.js dashboard
│   ├── app/                  # Routes and API handlers
│   ├── components/
│   ├── hooks/
│   ├── lib/
│   ├── package.json
│   └── package-lock.json
└── backend/
    └── gateway/              # C++ gateway and rate limiter
        ├── src/
        ├── public/
        ├── CMakeLists.txt
        ├── Dockerfile
        ├── docker-compose.yml
        ├── db.schema
        ├── env.example
        └── test_gateway.sh   # Integration tests
```
 
