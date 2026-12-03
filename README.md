# AI Gateway

An AI API gateway with a C++17 request-processing service and a Next.js control panel. The gateway presents an OpenAI-style chat-completions interface while routing requests to supported model providers, applying per-gateway policies, caching eligible responses, enforcing request quotas, and recording usage metadata.

The project contains two independently runnable and deployable applications. They can live together in one GitHub **monorepo** while being built and hosted as separate services:

- **Frontend (`frontend/`):** Next.js 15, React 19, TypeScript, Tailwind CSS 4, Supabase Auth/Database, and Stripe route handlers.
- **Backend (`backend/gateway/`):** C++17, Drogon, simdjson, cpp-httplib, Redis Stack, gRPC/Protocol Buffers, hiredis, and Supabase REST APIs.

A single repository does not require a single deployment: deploy the Next.js app from `frontend/` and the Dockerized C++ gateway from `backend/gateway/` independently. Both use the same Supabase project, while the gateway additionally requires Redis Stack.

> The sections below describe the implementation in the supplied source archives. A few dashboard controls and database migration artefacts are not fully aligned with the current backend; these are called out in [Implementation notes and current limitations](#implementation-notes-and-current-limitations).

## Contents

- [Capabilities](#capabilities)
- [Architecture](#architecture)
- [Technology stack](#technology-stack)
- [Repository layout](#repository-layout)
- [Create one GitHub monorepo](#create-one-github-monorepo)
- [Prerequisites](#prerequisites)
- [Database preparation](#database-preparation)
- [Run the gateway](#run-the-gateway)
- [Run the dashboard](#run-the-dashboard)
- [Deploy the backend separately](#deploy-the-backend-separately)
- [Deploy the frontend separately](#deploy-the-frontend-separately)
- [Connect the two deployments](#connect-the-two-deployments)
- [Gateway API](#gateway-api)
- [Configuration reference](#configuration-reference)
- [Integration test script](#integration-test-script)
- [Implementation notes and current limitations](#implementation-notes-and-current-limitations)

## Capabilities

### Gateway service

- **Unified model access:** accepts OpenAI-style chat-completion requests and routes them to OpenAI, Google Gemini, or Anthropic Claude using provider-specific adapters.
- **Ordered fallback chains:** executes configured text-model providers in sequence and advances to the next configured provider when an earlier provider fails. The image-generation route also supports an ordered provider/model chain.
- **Two-level response caching:** checks an exact-match Redis cache first, then an embedding-based semantic cache. Cache hits return a compatible chat-completion-shaped response and expose a cache-status response header.
- **Request-level DLP checks:** scans incoming prompt text for ten configured categories, including API credentials, cloud tokens, payment-card-like values, and email addresses. Each category can be configured to ignore, flag, or block a matching prompt.
- **Plan-based request quotas:** uses a separate gRPC rate-limiter service backed by Redis sorted sets and a Lua sliding-window operation.
- **Usage and request observability:** records provider/model, latency, HTTP status, token counts, cache result, and DLP outcome. Logging is queued and flushed in batches rather than issuing a database request on every API call.
- **Health and cache administration:** includes a health endpoint and a token-scoped configuration-cache invalidation endpoint.
- **Streaming path:** contains a Server-Sent Events (SSE) response path for requests with `"stream": true`.

### Dashboard

- **Public product site:** landing page with a product overview, feature sections, request-flow explanation, integration examples, pricing, testimonials, and calls to action.
- **Authentication screens:** Supabase email/password sign-up and sign-in, email-confirmation messaging, and a forgot-password email request.
- **Analytics overview:** request count, token usage, cache-hit rate, DLP block count, a seven-day token chart, provider distribution, and HTTP-status breakdown.
- **Request logs:** a refreshable table showing timestamp, provider/model, token totals, latency, cache status, HTTP status, and DLP action.
- **Fallback Chain Builder:** separate text and image chains; add/remove providers; choose built-in or custom model names; drag nodes to change priority; and save a chain to Supabase.
- **DLP policy screen:** policy rows for ten detection categories, with prompt-action and response-action selectors. The screen is paywalled in the UI for the free plan.
- **Settings and keys:** configure OpenAI, Google, and Anthropic API keys; enable or disable caching; set cache TTL; set the log-collection flag; and save the dashboard's rate-limit setting.
- **Gateway token controls:** displays a masked gateway token and copies the full token to the clipboard.
- **Theme support:** system, light, and dark themes through `next-themes`.
- **Stripe billing routes:** subscription checkout, a customer billing-portal session, and a webhook handler for subscription events.

## Architecture

```text
Application / OpenAI SDK
          |
          |  Authorization: Bearer <gateway-token>
          v
+-------------------------------+
| C++ Gateway (Drogon) :8080    |
|                               |
|  1. Resolve gateway config     |
|  2. Check quota over gRPC      |------> Rate limiter :50051
|  3. Scan prompt with DLP       |             |
|  4. Check exact cache          |             v
|  5. Check semantic cache       |           Redis
|  6. Execute provider chain     |             ^
|  7. Queue analytics            |             |
+-------------------------------+             |
          |                                    |
          +------> OpenAI / Gemini / Anthropic |
          |                                    |
          +------> Redis Stack <---------------+
          |
          +------> Supabase REST / Postgres

+------------------------------------------+
| Next.js Dashboard :3000                  |
| Supabase Auth + gateway settings + logs  |
| Fallback builder + DLP UI + Stripe APIs  |
+------------------------------------------+
```

### Request lifecycle

1. A client sends an OpenAI-style request to the gateway with its gateway token in the `Authorization` header.
2. The gateway loads the gateway configuration. It checks the in-process LRU cache first, Redis second, and Supabase REST as the origin on a cache miss. The in-process cache is capacity-bounded at 10,000 entries; Redis configuration entries are cached for 60 seconds.
3. The gateway asks the gRPC rate-limiter service to check the token's plan quota. The rate limiter stores request IDs in a Redis sorted-set sliding window.
4. The DLP engine scans incoming request text. A policy can allow the request, flag the detected category for logging, or stop the request with HTTP 403.
5. For eligible non-streaming chat requests, the gateway checks an exact response-cache entry and then a semantic vector-cache entry. On a miss, it executes the configured provider chain.
6. Request metadata is pushed to a bounded in-memory analytics queue. A worker flushes batches to a Redis Stream and Supabase.

The dashboard communicates directly with Supabase for authentication and user-owned gateway configuration/log queries. Its cache-invalidation API route forwards an authorization header to the gateway's administrative endpoint.

## Technology stack

| Area | Technologies |
|---|---|
| Frontend | Next.js 15, React 19, TypeScript 5.9, Tailwind CSS 4 |
| Dashboard UI | Recharts, Lucide React, Motion, next-themes |
| Authentication and data | Supabase Auth, `@supabase/ssr`, Supabase Postgres/REST |
| Billing | Stripe Node SDK and Stripe webhooks |
| Gateway HTTP server | C++17, Drogon |
| JSON parsing | simdjson |
| Upstream HTTP clients | cpp-httplib with OpenSSL |
| Config and response cache | Redis Stack / RedisSearch, hiredis, bounded LRU cache |
| Rate limiting | gRPC, Protocol Buffers, Redis sorted sets, Lua |
| Build and containerization | CMake, Docker, Docker Compose |

## Repository layout

The two ZIP files have different top-level folder names. For one clean repository, remove those wrapper-folder names and place the application contents in this layout:

```text
ai-gateway/
├── README.md
├── .gitignore
├── frontend/                         # contents of ai-gateway-dashboard-main/
│   ├── app/
│   ├── components/
│   ├── hooks/
│   ├── lib/
│   ├── package.json
│   └── package-lock.json
└── backend/
    └── gateway/                      # contents of ai-api-gateway-main/gateway/
        ├── src/
        ├── public/
        ├── CMakeLists.txt
        ├── Dockerfile
        ├── docker-compose.yml
        ├── db.schema
        ├── env.example
        └── test_gateway.sh
```

Keep the `gateway/` directory inside `backend/`: the Dockerfile and Compose file use paths relative to that directory. Do not put the two ZIP files inside the Git repository; extract their contents instead.

The supplied ZIP archives do not contain the original `.git` directories. Creating a monorepo from these ZIPs therefore creates a **new Git history**; it does not preserve the separate repositories' previous commits or branches.

## Create one GitHub monorepo

You only need one GitHub repository. The frontend and backend remain separate folders inside it, and each can have its own deployment configuration.

### 1. Extract both ZIPs into the monorepo structure (Windows PowerShell)

Run these commands from the folder that contains both downloaded ZIP files:

```powershell
$project = Join-Path $PWD "ai-gateway"
$frontTemp = Join-Path $PWD "_frontend_extract"
$backTemp = Join-Path $PWD "_backend_extract"

New-Item -ItemType Directory -Force -Path $project, (Join-Path $project "backend") | Out-Null

Expand-Archive -LiteralPath ".\ai-gateway-dashboard-main.zip" -DestinationPath $frontTemp -Force
Move-Item (Join-Path $frontTemp "ai-gateway-dashboard-main") (Join-Path $project "frontend")

Expand-Archive -LiteralPath ".\ai-api-gateway-main.zip" -DestinationPath $backTemp -Force
Move-Item (Join-Path $backTemp "ai-api-gateway-main\gateway") (Join-Path $project "backend\gateway")

Remove-Item $frontTemp, $backTemp -Recurse -Force
```

Copy this README to `ai-gateway/README.md`. Then create `ai-gateway/.gitignore` at the repository root. The existing frontend and backend `.gitignore` files can remain in their respective directories; the root file adds protection across the whole monorepo:

```gitignore
# Environment files and secrets
.env
.env.*
!.env.example
!.env.*.example

# Node.js / Next.js
**/node_modules/
**/.next/
**/out/

# C++ build outputs
backend/gateway/build/

# Logs and OS files
*.log
.DS_Store
Thumbs.db
```

**Before creating the first commit:** inspect `backend/gateway/db.schema` and `backend/gateway/test_gateway.sh`. The supplied snapshot contains hard-coded demo/provider credentials and a gateway token. Remove those literal values, replace them with safe placeholders or environment-variable references, and revoke/rotate the credentials if they were ever valid. Also review the full files and Git status for any other secrets. A `.gitignore` does not remove secrets already present in source files.

### 2. Initialize and push the single repository

Create an empty GitHub repository (for example, `ai-gateway`) without generating a second README or license, then run:

```bash
cd ai-gateway
git init
git branch -M main
git add README.md .gitignore frontend backend
git status                         # inspect the staged files before committing
git commit -m "chore: combine AI gateway frontend and backend"
git remote add origin https://github.com/<your-username>/ai-gateway.git
git push -u origin main
```

Replace `<your-username>` with your GitHub username. The `git status` check is important: do not commit `.env` files, provider credentials, gateway tokens, service-role keys, or other secrets. After this initial push, normal changes to either folder are committed and pushed from the same repository root.

### 3. How the monorepo is deployed

The repository is shared, but the deploy targets are separate:

- **Frontend project:** set its project root to `frontend/` on a Next.js host such as Vercel.
- **Backend service:** deploy `backend/gateway/` as a Docker Compose application on a Linux VM/VPS or another host that supports long-running Docker containers and persistent Redis Stack.

On Vercel, create a project for the monorepo and set its **Root Directory** to `frontend`. The Vercel documentation explains how to connect multiple projects to different directories in one repository: [Vercel monorepos](https://vercel.com/docs/monorepos). The backend is not a Next.js project and should not be selected as the root directory for the frontend deployment.

## Prerequisites

### Required services

- A Supabase project with the tables, columns, enum types, and access policies described in [Database preparation](#database-preparation).
- Redis Stack with RedisSearch/vector-search support. The included Compose file uses `redis/redis-stack:7.2.0-v9`.
- At least one provider API key for the model operations you intend to call:
  - OpenAI for OpenAI chat models and DALL-E image generation.
  - Google/Gemini for Gemini chat, embeddings, and Google image-generation paths.
  - Anthropic for Claude chat models.

### Local tooling

- Node.js and npm for the dashboard (Node.js 20+ is a practical baseline for this project).
- Docker Engine and the Docker Compose plugin for the recommended gateway setup.
- For a native gateway build: a C++17 compiler, CMake 3.16+, OpenSSL, zlib, hiredis (with TLS support for `rediss://`), Protobuf, gRPC C++ development libraries, `pkg-config`, and `grpc_cpp_plugin`. CMake FetchContent downloads the pinned simdjson, cpp-httplib, and Drogon dependencies.

## Database preparation

The backend expects these Supabase tables and types:

| Database object | Purpose / important fields used by the code |
|---|---|
| `gateways` | Owner, name, `gateway_token`, provider `api_keys` JSONB, cache settings, log-collection flag, and `plan_type` |
| `gateway_dlp_policies` | One policy per gateway/category, including `prompt_action`, `response_action`, and `is_enabled` |
| `gateway_fallback_chains` | One active JSONB chain per gateway and modality (`text` or `image`) |
| `gateway_logs` | Request ID, provider/model, duration, HTTP status, cache result, token counts, DLP action, and timestamp |
| `gateway_plan` | Plan enum used by `gateways.plan_type` (`free`, `basic`, and `premium` are referenced in the C++ rate limiter) |
| `dlp_action` | DLP action enum (`ignore`, `flag`, and `block`) |

The `gateway_fallback_chains` table definition and several indexes/RLS policies are present in `backend/gateway/db.schema`. However, the supplied `db.schema` is **not a clean, complete bootstrap migration**: it begins with a JSON catalogue export, assumes that core tables and enum types already exist, and then mixes migration SQL with demo seed statements. It also contains a historical partitioning section with fixed March–August 2026 partitions. Do not run the entire file unreviewed against a new or production database. Create/verify the base tables and enum types first, then extract and adapt the relevant migration statements into clean, ordered SQL migrations. Review the RLS policies for both dashboard access and the gateway's server-side Supabase REST access.

**Gateway provisioning is currently manual.** The sign-up page creates a Supabase Auth user, but the supplied frontend code does not create a corresponding `gateways` row or generate a token during sign-up. After creating a user, provision a `gateways` row for that user's Auth UUID with a unique `gtw_...` token and an `api_keys` JSON object. The dashboard expects to find at least one gateway row for the signed-in user. Add a secure database trigger or server-side provisioning endpoint before offering self-service onboarding in a public deployment.

For security, do not copy the demo account or provider credentials from the supplied seed section into a real environment. Generate your own gateway token and store your own provider keys. Keep the Supabase service-role key server-side only.

## Run the gateway

The Docker Compose setup builds the C++ gateway and starts Redis Stack. The gateway container starts both the HTTP gateway and its gRPC rate-limiter process.

1. Open the backend gateway directory:

   ```bash
   cd backend/gateway
   ```

2. Create a `.env` file (the supplied `env.example` is a starting point):

   ```dotenv
   SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   SUPABASE_ANON_KEY=YOUR_SUPABASE_KEY
   GATEWAY_INTERNAL_GEMINI_KEY=YOUR_GEMINI_KEY
   ```

   `GATEWAY_INTERNAL_GEMINI_KEY` is optional. When set, the gateway uses it for internal embedding generation; otherwise it looks for a Google/Gemini key in the gateway's `api_keys` configuration. The Compose file sets the container's `REDIS_URL` to the internal Redis service address.

3. Build and start the services:

   ```bash
   docker compose up --build
   ```

4. Check the gateway health endpoint:

   ```bash
   curl http://localhost:8080/health
   ```

   The response includes the service status, Redis connectivity, and the current L1-cache size/capacity. A healthy HTTP process with `"redis": false` does not mean caching and rate limiting are fully available; check the Redis container and logs.

5. Follow service logs when debugging:

   ```bash
   docker compose logs -f gateway redis
   ```

The gateway listens on port `8080`. The gRPC rate limiter listens on port `50051` inside the gateway container; it is started by the container entrypoint and does not need to be exposed to the host for the included single-container setup.

## Run the dashboard

1. Open the frontend directory:

   ```bash
   cd frontend
   ```

2. Install the locked dependencies:

   ```bash
   npm ci
   ```

3. Create `.env.local` with the Supabase and site settings:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   NEXT_PUBLIC_SITE_URL=http://localhost:3000

   # Required only for the Stripe billing routes/webhook:
   STRIPE_SECRET_KEY=YOUR_STRIPE_SECRET_KEY
   STRIPE_WEBHOOK_SECRET=YOUR_STRIPE_WEBHOOK_SIGNING_SECRET
   SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVER_ONLY_SERVICE_ROLE_KEY
   ```

   The checked-in frontend `.env.example` is an AI Studio starter template and does not list all variables used by the dashboard. The current dashboard uses the `NEXT_PUBLIC_SUPABASE_*` variables above. `SUPABASE_SERVICE_ROLE_KEY` is used by the Stripe webhook route and must never be exposed to browser code.

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open `http://localhost:3000`.

For a production build:

```bash
npm run build
npm run start
```

The dashboard currently contains a hard-coded deployed gateway URL in its cache-invalidation route and in several example snippets. For a self-hosted deployment, replace the runtime URL with `GATEWAY_BASE_URL` as shown in [Deploy the frontend separately](#deploy-the-frontend-separately), then update the display snippets/status links to your own API domain. The Stripe price ID is also hard-coded in the pricing/billing components; replace it with a Price ID from your own Stripe account when enabling billing.


## Deploy the backend separately

The backend is a long-running C++ HTTP server plus a gRPC rate-limiter process. The supplied Dockerfile builds both executables into one container, and the supplied Compose file starts that container alongside Redis Stack. Deploy this part on a Linux VM/VPS or a container host that supports Docker and the required long-running processes. A serverless function-only host is not an appropriate target for this service as currently implemented.

### 1. Prepare the backend environment

On the backend host, clone the monorepo and enter the gateway directory:

```bash
git clone https://github.com/<your-username>/ai-gateway.git
cd ai-gateway/backend/gateway
cp env.example .env
```

Edit `.env`:

```dotenv
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
GATEWAY_INTERNAL_GEMINI_KEY=YOUR_GEMINI_KEY
```

`SUPABASE_URL` and `SUPABASE_ANON_KEY` are required by the container entrypoint. `GATEWAY_INTERNAL_GEMINI_KEY` is optional and is used for internal embedding generation when configured. Set up the Supabase schema and provision a gateway record/token as described in [Database preparation](#database-preparation) before expecting authenticated model requests to work.

### 2. Build and run the gateway stack

```bash
docker compose up --build -d
docker compose ps
docker compose logs -f gateway
```

Verify the service from the host:

```bash
curl http://127.0.0.1:8080/health
```

The Compose network lets the gateway reach Redis using `tcp://redis:6379`. The gateway container also starts the gRPC rate limiter internally on port `50051`; the supplied Compose file does not publish that gRPC port to the host.

### 3. Apply production network rules

The supplied Compose file publishes Redis Stack ports `6379` and `8001` on the host. Those are useful for local development, but **do not expose them to the public internet**. For a public deployment, remove the `ports` section from the `redis` service so Redis is reachable only from the Compose network. Bind the gateway to loopback if a reverse proxy runs on the same VM:

```diff
 services:
   redis:
-    ports:
-      - "6379:6379"
-      - "8001:8001"
+    # No host ports: gateway reaches Redis over the Compose network.
 
   gateway:
     ports:
-      - "8080:8080"
+      - "127.0.0.1:8080:8080"
```

Keep the `redis_data` named volume so Redis data survives container replacement. Expose the public HTTPS endpoint through a reverse proxy or managed TLS ingress, and point it at `127.0.0.1:8080`. For example, a Caddy site definition can use:

```caddyfile
api.example.com {
    reverse_proxy 127.0.0.1:8080
}
```

Use your own domain and TLS setup. Configure the server firewall to expose only the ports required by that reverse proxy (normally 80/443); do not expose Redis or the internal gRPC rate limiter. After DNS and TLS are ready, verify `https://api.example.com/health` and use that HTTPS origin as the gateway base URL in the frontend and client examples.

> The Compose file is the deployment starting point, not a complete production-hardening package. Review Redis authentication/networking, persistent-volume backups, Supabase RLS/service access, secrets management, monitoring, and the gateway's wildcard CORS policy before using it with real users.

## Deploy the frontend separately

The frontend is a standard Next.js application. It can be deployed independently from the C++ backend. A straightforward option is to create a Vercel project connected to the same monorepo and set the project's **Root Directory** to `frontend`.

### 1. Configure the frontend project

In the hosting dashboard, import the GitHub monorepo and set:

| Setting | Value |
|---|---|
| Framework preset | Next.js (auto-detected) |
| Root Directory | `frontend` |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output directory | Leave the Next.js default |

Vercel's monorepo workflow supports creating a project for a selected directory in a shared repository. See [Vercel's monorepo guide](https://vercel.com/docs/monorepos) and [Next.js deployment guide](https://vercel.com/docs/frameworks/full-stack/nextjs). For another Node.js host, use `frontend/` as the application root and run the same npm install/build/start scripts.

### 2. Add frontend environment variables

Set these in the frontend host's production environment settings (not in the Git repository):

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
NEXT_PUBLIC_SITE_URL=https://YOUR_FRONTEND_DOMAIN

# Needed for the cache-invalidation route after the code change below:
GATEWAY_BASE_URL=https://api.example.com

# Only needed when enabling the Stripe routes/webhook:
STRIPE_SECRET_KEY=YOUR_STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET=YOUR_STRIPE_WEBHOOK_SIGNING_SECRET
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVER_ONLY_SERVICE_ROLE_KEY
```

`NEXT_PUBLIC_*` values are available to browser-side code. Never prefix private values such as `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, or `SUPABASE_SERVICE_ROLE_KEY` with `NEXT_PUBLIC_`. The Supabase service-role key must remain server-side only. Set `NEXT_PUBLIC_SITE_URL` to the public frontend origin, not the backend URL.

### 3. Make the gateway URL configurable before deploying

**Required for your own backend deployment:** `frontend/app/api/admin/invalidate-cache/route.ts` currently sends requests to the hard-coded URL `https://ai-api-gateway-2.onrender.com`. Without changing it, the dashboard's cache-invalidation action will keep calling that hosted gateway instead of the backend you deploy.

Replace the hard-coded `fetch(...)` target in that file with an environment-based target and a missing-variable check:

```typescript
const gatewayBaseUrl = process.env.GATEWAY_BASE_URL?.replace(/\/$/, "");
if (!gatewayBaseUrl) {
  return NextResponse.json(
    { error: "GATEWAY_BASE_URL is not configured" },
    { status: 500 }
  );
}

const response = await fetch(`${gatewayBaseUrl}/admin/invalidate-cache`, {
  method: "POST",
  headers: {
    Authorization: authHeader,
  },
});
```

Keep the existing response/error handling after this block. Add `GATEWAY_BASE_URL` to the hosting provider's server-side environment variables and redeploy. This variable is **not used by the supplied code until you make the change above**.

The landing-page status links and the integration snippets in `frontend/components/landing/`, `frontend/components/ui/`, and `frontend/app/dashboard/settings/page.tsx` also contain the original hosted gateway URL as display content. Update those URLs to your deployed gateway domain so that the public documentation and copy/paste examples do not point to the old service. These are separate from the cache-invalidation route's runtime URL.

### 4. Deploy and verify

The frontend deployment should install dependencies with `npm ci` and build with `npm run build`. Vercel detects Next.js automatically when `frontend/` is selected as the root directory. After deployment:

1. Open the deployed frontend URL and verify the landing page and dashboard routes.
2. Check the browser/server logs for missing Supabase environment variables.
3. Verify Supabase Auth's site URL and allowed redirect URLs include your deployed frontend domain.
4. Sign in using a user that already has a provisioned `gateways` row; signup alone does not provision one in this source snapshot.
5. Test cache invalidation and confirm the Next.js route calls your own `GATEWAY_BASE_URL`.

For Stripe, configure the webhook endpoint as `https://YOUR_FRONTEND_DOMAIN/api/stripe/webhook`, set the webhook signing secret, and replace the hard-coded Stripe Price ID in the billing/pricing components with a Price ID from your own Stripe account before enabling paid subscriptions.

## Connect the two deployments

After both services are live, the relationship should look like this:

```text
Users / OpenAI-compatible clients
          |
          +------> https://YOUR_FRONTEND_DOMAIN
          |          Next.js dashboard
          |          Supabase Auth / settings / logs
          |          /api/admin/invalidate-cache
          |                    |
          |                    | GATEWAY_BASE_URL
          |                    v
          +------> https://YOUR_API_DOMAIN
                     C++ AI Gateway :8080
                     Redis Stack + gRPC rate limiter
                              |
                              +----> OpenAI / Google / Anthropic
                              +----> Supabase REST / Postgres
```

Use the following checks to verify the integration:

```bash
# Public backend health
curl https://YOUR_API_DOMAIN/health

# Authenticated chat request
curl https://YOUR_API_DOMAIN/v1/chat/completions \
  -H "Authorization: Bearer $GATEWAY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"model":"google/gemini-2.5-flash","messages":[{"role":"user","content":"Hello"}]}'
```

The frontend dashboard queries Supabase for authentication, gateway configuration, and logs; the cache-invalidation API route is the frontend-to-gateway server-side call described above. API clients can call the gateway directly using its HTTPS base URL and a provisioned gateway token.

## Gateway API

All protected endpoints expect the gateway token as a Bearer token:

```http
Authorization: Bearer gtw_YOUR_GATEWAY_TOKEN
Content-Type: application/json
```

### Endpoints

| Method | Path | Authentication | Description |
|---|---|---|---|
| `POST` | `/v1/chat/completions` | Gateway token | OpenAI-style chat-completion request; supports provider routing, configured text fallback, request DLP, cache checks, and a streaming code path |
| `POST` | `/v1/embeddings` | Gateway token | Creates a text embedding through Google's `text-embedding-004` API |
| `POST` | `/v1/images/generations` | Gateway token | Routes image prompts through configured OpenAI/Google image-provider options |
| `POST` | `/admin/invalidate-cache` | Non-empty Bearer token | Removes that token's in-process and Redis **gateway-configuration** cache entries |
| `GET` | `/health` | None | Returns process and Redis/L1-cache health information |

### Chat-completion example

Use a provider-prefixed model name so the intended provider is explicit:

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

The provider prefixes used by the gateway are `google`, `openai`, and `anthropic`. If a model name has no prefix, the request parser treats names containing `gemini` as Google and defaults other names to OpenAI.

### OpenAI SDK example

The gateway returns an OpenAI-style chat-completion response shape, so it can be used as a custom base URL with an OpenAI SDK client:

```javascript
import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "http://localhost:8080/v1",
  apiKey: process.env.GATEWAY_TOKEN,
});

const completion = await client.chat.completions.create({
  model: "anthropic/claude-3-haiku-20240307",
  messages: [{ role: "user", content: "Hello from the gateway" }],
});

console.log(completion.choices[0].message.content);
```

### Cache controls

The chat-completion route recognises these request headers:

| Header | Behaviour |
|---|---|
| `cf-aig-skip-cache: true` | Bypass response-cache lookup and storage for the request |
| `cf-aig-cache-key: <key>` | Use a caller-supplied exact-cache key instead of the generated model/prompt key |

Responses include `cf-aig-cache-status` with values such as `HIT`, `MISS`, or `SKIP`.

The semantic cache uses 768-dimensional Google embeddings, RedisSearch K-nearest-neighbour lookup, and a model-name match before returning a cached answer. Response caching is intentionally limited to relatively simple requests: the standard chat path excludes streaming requests, image-containing messages, JSON-mode requests, multi-message conversations, DLP-matched prompts, and prompts outside the configured length range.

## Configuration reference

### Gateway environment variables

| Variable | Required | Description |
|---|---:|---|
| `REDIS_URL` | Yes for full functionality | Redis connection URL (`redis://`, `rediss://`, or the `tcp://` form used by the Compose network) |
| `SUPABASE_URL` | Yes | Supabase project URL used by the C++ REST client |
| `SUPABASE_ANON_KEY` | Yes in the current entrypoint | Key passed by the gateway to Supabase REST requests |
| `GATEWAY_INTERNAL_GEMINI_KEY` | No | Shared Gemini key for internal cache embeddings and the embeddings route; falls back to a gateway-configured Google/Gemini key |
| `RATE_LIMITER_URL` | No | gRPC target for the rate-limiter service; defaults to `localhost:50051` in the C++ config |

### Dashboard environment variables

| Variable | Required for | Description |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Dashboard | Supabase project URL used by browser/server clients |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Dashboard | Supabase anon/public key used by the Supabase SSR clients |
| `NEXT_PUBLIC_SITE_URL` | Stripe routes | Absolute frontend URL used for checkout and billing-portal return URLs |
| `GATEWAY_BASE_URL` | Cache invalidation after the code change in [Deploy the frontend separately](#deploy-the-frontend-separately) | Public HTTPS origin of your deployed C++ gateway; the supplied code does not read this variable until you replace the hard-coded URL in the route |
| `STRIPE_SECRET_KEY` | Stripe routes | Stripe server-side secret key |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook | Stripe webhook signing secret |
| `SUPABASE_SERVICE_ROLE_KEY` | Stripe webhook | Server-only Supabase service-role key used for subscription updates |

Provider API keys are stored per gateway in the `gateways.api_keys` JSONB object. The current dashboard exposes `openai`, `google`, and `anthropic` key fields.

## Integration test script

The backend includes `backend/gateway/test_gateway.sh`, a curl-based integration suite. It exercises health, Gemini/OpenAI chat, exact and semantic cache behaviour, cache bypass/custom keys, multi-turn prompts, system prompts, image input, JSON mode, generation parameters, embeddings, DLP outcomes, rate limiting, image generation, invalid requests, authentication errors, cache invalidation, and fallback exhaustion/recovery.

Run it against a running gateway after provisioning a gateway token and configuring provider keys:

```bash
cd backend/gateway
BASE=http://localhost:8080 TOKEN="$GATEWAY_TOKEN" bash test_gateway.sh
```

The script is an integration test, not a self-contained unit-test suite: its results depend on Redis, Supabase, a provisioned gateway record, provider credentials, and provider-side model availability. Supply your own `TOKEN`; do not rely on the script's checked-in default token.

## Implementation notes and current limitations

These points are important when self-hosting or extending the supplied snapshot:

1. **Provisioning is not automated.** Sign-up creates an Auth user, but no supplied frontend handler or database trigger creates the user's `gateways` row. Provision one securely before using the dashboard.
2. **The database file needs cleanup.** `db.schema` is a mixed catalogue/migration/seed artefact rather than a clean first-install schema. Its seed section contains demo-user data and real-looking provider credentials. Its partitioning section defines only March–August 2026 partitions and must not be run unchanged for a later deployment. Remove secrets and demo credentials from files and Git history; rotate them if they were valid.
3. **DLP response actions are UI/configuration only in this snapshot.** The dashboard stores both `prompt_action` and `response_action`, but the C++ request path checks the prompt action before forwarding. The supplied backend does not scan model responses and enforce `response_action`.
4. **Some builder settings are not enforced.** Fallback nodes store `timeout_ms`, and the builder also stores a node temperature value. The current chain executor reads provider/model and parses `timeout_ms`, but does not apply per-node timeouts; the node temperature is not passed into provider calls. Upstream clients use their own fixed timeout settings.
5. **The displayed rate-limit setting is not the enforced quota.** The dashboard saves `rate_limit_per_minute`, but the C++ rate-limiter service currently uses hard-coded plan tiers: free 15 requests/minute, basic 100/minute, and premium 1,000/minute. It fails open when Redis or the gRPC rate limiter is unavailable.
6. **Log-content wording is broader than the actual database insert.** When `collect_logs` is enabled, prompt/response fields are added to Redis Stream analytics entries. The Supabase bulk insert currently stores request metadata and usage fields, not prompt/response text, despite the dashboard's “Store prompts/responses in DB” wording.
7. **Analytics are based on a bounded query.** The dashboard loads at most 500 recent log rows for its overview calculations and at most 50 rows for the request-log table. The overview is calculated on page load; the source does not implement a live Supabase subscription.
8. **Password reset is incomplete.** The forgot-password page requests an email link whose redirect target is `/reset-password`, but the supplied frontend archive does not include that route.
9. **Billing requires project-specific setup.** Stripe keys, webhook endpoint configuration, and the hard-coded Price ID need to be replaced with your own values. The webhook updates subscription metadata; verify plan transitions and backend enforcement before relying on it for production entitlements.
10. **The gateway cache invalidation endpoint targets configuration caches.** It deletes the token's L1 and Redis configuration entries. It does not flush all exact-match or semantic response-cache entries.
11. **Credential protection needs a production review.** The dashboard writes provider keys into the `gateways.api_keys` JSONB field. An AES helper and token-generation helper exist in `frontend/lib/security.ts`, but they are not wired into the settings/provisioning flow; do not describe the current key-storage path as encrypted. Review Supabase RLS and move privileged operations behind server-side code before production use.
12. **The backend image omits the static `public/` directory.** The C++ server sets `./public` as its document root, but the supplied Dockerfile copies the executables and entrypoint only. The Next.js dashboard is the separately packaged web interface; do not rely on the C++ static page being present in the Docker image without updating the Dockerfile.

The project provides a substantial working foundation for a multi-provider gateway and control panel. Treat the limitations above as items to resolve before describing the snapshot as fully production-ready or as implementing the corresponding controls end to end.
