# Deployment, Testing & Operations Guide

This guide covers testing procedures, Cloudflare Workers & D1 hosting setup, environment/secret configuration, domain routing **TODOs**, and ongoing maintenance for the Global Era RP website project.

---

## 1. Architecture & Compatible Hosting Options

### Current Full-Stack Topology
Configured in [wrangler.jsonc](../wrangler.jsonc):
- **Single-Origin Full-Stack Deployment:** One Cloudflare Worker (`global-era-rp`, entrypoint `./worker/index.ts`) handles `/api/*` API routes first (`"run_worker_first": ["/api/*"]`) and delegates all other paths to the `./dist` Vite React SPA via `ASSETS` (`"not_found_handling": "single-page-application"`).
- **Primary Database (`DB`):** Cloudflare D1 (`global-era-rp-db`), queried atomically via `env.DB.prepare/batch` from `worker/routes/*` and `migrations/`.
- **Runtime Settings:** `compatibility_date: "2026-12-08"`, `compatibility_flags: ["nodejs_compat"]`, `observability.enabled = true`, `traces.enabled = true`.

### Hosting Comparison (No Unnecessary Migration Required)

| Hosting Option | Compatibility | Verdict & Reasoning |
|---|---|---|
| **Cloudflare Workers + Static Assets + D1** *(Already configured)* | **Native 100%** | **Recommended.** Zero code changes or framework migration needed. Single domain serves main site, `/shop`, `/admin`, and `/api/*` together, giving native HTTPS/TLS edge termination, same-origin `SameSite=Lax` cookies without CORS headaches, edge asset caching via [public/\_headers](../public/_headers), and direct D1 binding latency. |
| **Cloudflare Pages + Pages Functions + D1** | Compatible with small adapter | Unnecessary unless the team explicitly wants Git-driven Pages previews over the unified Worker Assets workflow (`wrangler deploy` already bundles `dist/` + `worker/index.ts` cleanly). |
| **Separate Node/VPS/Docker Host or Split Frontend+Backend Hosts** *(e.g. Vercel + Render)* | **Requires rewrite** | **Not recommended.** Worker APIs depend on `D1Database` bindings (`prepare`, `batch`, `first`, `all`) and `workerd` Web Crypto/Worker runtime; moving off Cloudflare would require rewriting DB queries for another SQL engine and managing cross-origin CORS/cookies across domains. |

---

## 2. Production Build, Verification & Start Scripts

Available scripts in [package.json](../package.json):
- **`npm run build`**: Type-checks both frontend (`tsconfig.json`) and Worker (`tsconfig.worker.json`), then builds production assets into `dist/`.
- **`npm run start`**: Launches `wrangler dev --port 4173` serving the compiled `./dist` frontend alongside `/api/*` Worker routes and local D1 (`run npm run build` first).
- **`npm run deploy:dry-run`**: Runs `npm run build` followed by `wrangler deploy --dry-run --outdir .wrangler/dry-run` to validate the full production bundle without publishing.
- **`npm run verify`**: Runs `npm run typecheck`, `npm test` (`16` Miniflare + D1 automated tests), and `npm run deploy:dry-run` end-to-end.
- **`npm run db:migrate:local` / `npm run db:migrate:remote`**: Applies SQL migrations locally or to remote production D1.

---

## 2. D1 Database Setup & Non-Destructive Migrations

### Migrations Inventory
1. [0001_initial_schema.sql](../migrations/0001_initial_schema.sql) — `users`, `player_profiles`, `sessions`, `products`, `orders`, `order_items`, `payment_attempts`, `webhook_events`, `rate_limits`.
2. [0002_seed_shop_catalog.sql](../migrations/0002_seed_shop_catalog.sql) — Initial placeholder Web Shop products (`INSERT OR IGNORE`, `is_placeholder = 1`).
3. [0003_admin_rbac_mfa_cms.sql](../migrations/0003_admin_rbac_mfa_cms.sql) — Additive `orders` delivery columns, `sessions.mfa_verified_at`, `staff_assignments`, `user_mfa`, `site_announcements` (1 unpublished draft via `INSERT OR IGNORE`), `site_cms_overrides` (3 disabled slots via `INSERT OR IGNORE`), and `admin_audit_logs`.
4. [0004_devblog_news_cms.sql](../migrations/0004_devblog_news_cms.sql) — Empty `devblog_overrides` table preserving all existing Dev Blog entries.
5. [0005_game_fulfillment_queue.sql](../migrations/0005_game_fulfillment_queue.sql) — Additive `delivery_queue`, `delivery_logs`, and `game_s2s_replays` tables.
6. [0006_shop_bundle_visuals.sql](../migrations/0006_shop_bundle_visuals.sql) — Updates default shop fallback images on special bundles to dedicated `/images/shop/*.webp` visuals without overwriting admin overrides.

### Local Migration Commands
```bash
npm run db:migrate:local
```
To inspect local D1 tables/rows cleanly during development:
```bash
npx wrangler d1 execute global-era-rp-db --local --command "SELECT name FROM sqlite_master WHERE type='table';"
```

### Remote D1 Provisioning (`TODO` Before First Deploy)
`wrangler.jsonc` does **not** contain a remote `database_id` yet because a remote Cloudflare D1 database has not been bound in source. Before deploying to Cloudflare:
1. Authenticate Wrangler with your Cloudflare account:
   ```bash
   npx wrangler login
   ```
2. **`TODO` — Create the remote D1 database:**
   ```bash
   npx wrangler d1 create global-era-rp-db
   ```
3. **`TODO` — Add the returned `database_id`** into the `d1_databases` block in [wrangler.jsonc](../wrangler.jsonc).
4. Apply all 5 migrations safely to remote D1:
   ```bash
   npx wrangler d1 migrations apply global-era-rp-db --remote
   ```
   *(Never alter historical migration files already applied; always append a new `000N_*.sql` migration.)*

---

## 3. Environment & Secret Setup

### Local Environment (`.dev.vars`) & `.env.example` Template
Review [.env.example](../.env.example) for placeholder documentation, and copy [.dev.vars.example](../.dev.vars.example) to `.dev.vars` (gitignored):
```dotenv
SESSION_SECRET=replace-with-local-random-secret
PAYMENT_WEBHOOK_SECRET=replace-with-local-sandbox-webhook-secret
PAYMENT_PROVIDER=sandbox
LIVE_PAYMENTS_ENABLED=false
SANDBOX_MODE=true
ADMIN_BOOTSTRAP_EMAILS=
GAME_INTEGRATION_ENABLED=false
GAME_SERVER_HMAC_SECRET=
GAME_SERVER_HMAC_SECRET_NEXT=
GAME_SERVER_KEY_ID=gs_key_v1
ALLOWED_ORIGINS=
```

### Production Cloudflare Worker Secrets (`TODO` Before Deploy)
Run `wrangler secret put` in your Cloudflare account (generate values with `openssl rand -hex 32` or equivalent 256-bit CSPRNG):
```bash
npx wrangler secret put SESSION_SECRET
# Optional until a payment gateway adapter is configured:
npx wrangler secret put PAYMENT_WEBHOOK_SECRET
# Required only when enabling Bort Studios game-server S2S integration:
npx wrangler secret put GAME_SERVER_HMAC_SECRET
```
And ensure non-secret defaults in [wrangler.jsonc](../wrangler.jsonc) remain safe for production:
- `"PAYMENT_PROVIDER": "unconfigured"` (until live adapter selected)
- `"LIVE_PAYMENTS_ENABLED": "false"`
- `"SANDBOX_MODE": "false"` (critical: prevents client `/api/sandbox/*` webhook simulation in production)
- `"ADMIN_BOOTSTRAP_EMAILS": ""` (set temporarily only for initial Owner registration, then clear immediately!)
- `"GAME_INTEGRATION_ENABLED": "false"` (keep disabled until staging test with Bort Studios completes)
- `"ALLOWED_ORIGINS": ""` (same-origin is automatic; optionally set comma-separated canonical HTTPS origins such as `"https://globalerarp.com,https://www.globalerarp.com"` if multiple hostnames serve requests directly)

---

## 4. Testing Procedures

### A. Static Typechecking & Automated Test Suite (Miniflare + D1)
```bash
npm run typecheck
npm test
```
[vitest.config.ts](../vitest.config.ts) runs automated Workers tests against freshly migrated ephemeral D1 instances (`applyD1Migrations` in [test/apply-migrations.ts](../test/apply-migrations.ts)):
- [test/api.test.ts](../test/api.test.ts): User registration (with mandatory `externalPlayerId`), login/logout, PBKDF2 password verification, brute-force `429` rate limiting, direct non-credential profile updates, extra-step verified email/ID changes, D1 catalog filtering, server-computed checkout totals, cross-user order isolation (`403`), idempotency keys, HMAC-SHA256 webhook verification, replay protection, failed/retry/cancel transitions, and unconfigured payment mode blocking.
- [test/admin.test.ts](../test/admin.test.ts): Unauthenticated `401` and player `403` enforcement, 5-tier RBAC boundaries, privilege-escalation blocks (`403`), last-owner revoke/demote protection (`409`), TOTP MFA encryption + pending-session enforcement (`403 MFA_REQUIRED`) + one-time recovery codes, unpaid order delivery blocking (`409 CANNOT_DELIVER_UNPAID`), Dev Blog override/revert sync, and audit log capture.
- [test/game-integration.test.ts](../test/game-integration.test.ts): Disabled-by-default `503 GAME_INTEGRATION_DISABLED`, S2S HMAC signature validation, tampered body rejection, timestamp skew limits, `401 REPLAY_DETECTED`, unpaid/sandbox order isolation, atomic single & batch claims (`409 ALREADY_CLAIMED`), idempotent `/ack` retries, offline player `player_offline` deferrals without retry exhaustion, `temporary_outage` backoff & `delivery_logs`, lease expiration recovery, `permanent_rejection` -> admin hold, and `GAME_SERVER_HMAC_SECRET_NEXT` rotation.

### B. Sandbox Payment Testing (Local Browser & API)
1. Ensure `.dev.vars` sets `PAYMENT_PROVIDER=sandbox`, `SANDBOX_MODE=true`, and `LIVE_PAYMENTS_ENABLED=false` with a random `PAYMENT_WEBHOOK_SECRET`.
2. Build & start the local combined app:
   ```bash
   npm run build
   npx wrangler dev --port 4173
   ```
3. Browse to `http://127.0.0.1:4173/shop`, sign up as a Citizen account, add placeholder products to the cart, and submit Checkout.
4. On `/shop/orders/:id`, use sandbox controls (or `POST /api/sandbox/orders/:orderId/simulate` with `outcome`: `'succeeded' | 'failed' | 'canceled'`) to test webhook verification, retries, and cancellations.
5. Append `?simulate=error` or `?simulate=empty` in `/shop` while `SANDBOX_MODE=true` to verify error and empty UI states.

### C. End-to-End Admin & CMS Testing
1. Temporarily add your test email to `ADMIN_BOOTSTRAP_EMAILS` in `.dev.vars` and restart `npx wrangler dev`.
2. Register/log in with that email, then visit `/admin`:
   - Enroll TOTP MFA under **MFA & Security**, re-log in, and confirm admin tabs require your 6-digit authenticator or recovery code.
   - Verify **Products** edits reflect immediately on `/shop`.
   - Verify **Content & News** announcements and Dev Blog overrides appear on `/`, and use **Revert Default** to confirm clean restoration.
3. Clear `ADMIN_BOOTSTRAP_EMAILS=` in `.dev.vars` afterward.

---

## 5. Custom Domain, DNS & HTTPS Setup (Bort Studios Domain)

Because the domain is purchased separately by Bort Studios, keep both frontend (`/`, `/shop`, `/admin`) and backend (`/api/*`) bound to the **same canonical domain** (e.g., `https://globalerarp.com`) so `ge_rp_sid` session cookies (`HttpOnly; SameSite=Lax; Path=/; Secure`) work cleanly across all routes without cross-domain tracking restrictions.

### Step-by-Step DNS & Cloudflare Domain Attachment (`TODO` at Launch)
1. **Onboard Domain to Cloudflare DNS:**
   - Add the domain in the Cloudflare Dashboard and update your registrar's nameservers to the assigned Cloudflare nameservers.
2. **Enforce Strict HTTPS Edge Security:**
   - Under **SSL/TLS -> Overview**, set encryption mode to **Full (Strict)**.
   - Under **SSL/TLS -> Edge Certificates**, enable **Always Use HTTPS**, **Automatic HTTPS Rewrites**, and **Minimum TLS Version: 1.2** (prefer TLS 1.3 enabled).
3. **Bind Custom Domain to the Worker:**
   - In **Workers & Pages -> global-era-rp -> Settings -> Domains & Routes -> Add -> Custom Domain**, attach your canonical hostname (e.g. `globalerarp.com`). Cloudflare automatically issues the managed edge TLS certificate and DNS record.
   - Or configure `"routes"` explicitly in [wrangler.jsonc](../wrangler.jsonc) using custom domains (`{ "pattern": "globalerarp.com", "custom_domain": true }`).
4. **Canonicalize `www` Subdomain (Prevent Split Session Cookies):**
   - Attach `www.globalerarp.com` as a Redirect Rule -> `301` Permanent Redirect to `https://globalerarp.com$1` so Citizen logins and cart/cookie state never split between `www.` and apex hostnames.
   - If you ever intentionally serve API traffic from an alternate canonical origin (e.g., a staging domain), add its exact origin (`https://staging.globalerarp.com`) to `ALLOWED_ORIGINS` (`worker/lib/http.ts` rejects unexpected cross-origin mutating browser requests with `403 CORS_ORIGIN_DENIED`).
5. **Verify Live Endpoint & Headers Post-Cutover:**
   - Confirm `GET https://<domain>/api/health` returns HTTP `200` with `"database": "ok"`, `"migrationsReady": true`, `Strict-Transport-Security`, `X-Frame-Options: DENY`, and `X-Content-Type-Options: nosniff`.
   - Sign in on `https://<domain>` and inspect response headers to confirm `Set-Cookie: ge_rp_sid=...; Path=/; HttpOnly; SameSite=Lax; ...; Secure`.

---

## 6. Health Checks, Structured Logging, Error Handling & Rollback

### Health & Monitoring Endpoints
- **`GET /api/health` (Readiness Probe):** Verifies D1 connectivity and confirms all 5 core tables (`users`, `products`, `orders`, `staff_assignments`, `delivery_queue`) are migrated; returns `200 { ok: true, status: "healthy", checks: { database: "ok", migrationsReady: true } }` or `503 { status: "degraded" }`.
- **`GET /api/health/live` (Liveness Ping):** Zero-DB Worker check returning `200 { ok: true, status: "alive" }`.

### Structured Logging & Client Error Recovery
- Worker logs emit structured JSON with `requestId` (`CF-Ray` fallback `UUID`, echoed in `X-Request-Id`), `method`, `path`, `status`, and `durationMs` for `401`/`403`/`429` (`warn`) and `>= 500` / uncaught exceptions (`error`) without logging cookies, credentials, or secrets.
- Inspect live Worker logs during staging or rollout with `npx wrangler tail`.
- React UI mounts inside [ErrorBoundary.tsx](../src/components/ErrorBoundary.tsx) so unexpected frontend exceptions present a clean recovery screen rather than a blank viewport.

### Backup & Rollback Procedures
1. **Pre-Release D1 Snapshot (Always before remote migrations):**
   ```bash
   mkdir -p backups
   npx wrangler d1 export global-era-rp-db --remote --output="./backups/pre-release-$(date +%Y%m%d-%H%M).sql"
   ```
2. **Application Rollback (Code Only):**
   - If a Worker release introduces a regression without incompatible schema removals (all schema migrations `0001`–`0005` are additive!), roll back instantly to the previous Cloudflare deployment:
     ```bash
     npx wrangler deployments list
     npx wrangler rollback
     ```
3. **Database Migration Policy & Recovery:**
   - Because production migrations are strictly **additive** (`CREATE TABLE IF NOT EXISTS`, `ALTER TABLE ... ADD COLUMN`), rolling back Worker code works cleanly against newly applied columns without destructive `DROP` scripts.
   - If data corruption or bad bulk writes occur, use **Cloudflare D1 Time Travel** (`npx wrangler d1 time-travel restore global-era-rp-db --timestamp=<ISO_OR_BOOKMARK>`) or inspect/restore from your logical `wrangler d1 export` backup in staging before applying targeted fixes.

---

## 7. Production Readiness Checklist & Current Blockers

### Ready Today (Verified)
- [x] Frontend Vite React SPA (`/` landing, `/shop`, `/shop/checkout`, `/shop/orders`, `/admin` lazy split) compiles cleanly.
- [x] Strict Worker cookie flags (`HttpOnly; SameSite=Lax; Path=/`, `Secure` on HTTPS / `X-Forwarded-Proto: https`).
- [x] CORS / `Origin` enforcement (`OPTIONS` preflight handling + `403 CORS_ORIGIN_DENIED` on untrusted cross-origin state mutations).
- [x] Edge & API security headers (`public/_headers` + Worker response wrapper: `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security` on HTTPS).
- [x] Real D1 readiness health probe (`/api/health`), liveness ping (`/api/health/live`), structured error logging with `X-Request-Id`, and React `ErrorBoundary`.
- [x] Staff RBAC (`5` roles), TOTP MFA (`AES-GCM` + hashed recovery codes), last-owner protection, and audit logging.
- [x] Automated typecheck, Vite/Wrangler dry-run build, and full Miniflare/D1 test suite.

### Explicit Blockers Before Production Go-Live (`TODO`)
1. **Remote Cloudflare D1 Not Provisioned (`Blocker`):** Create `global-era-rp-db`, bind `database_id` in [wrangler.jsonc](../wrangler.jsonc), and run `npm run db:migrate:remote`.
2. **Domain & Cloudflare DNS Not Attached (`Blocker`):** Configure Bort Studios' purchased domain, Custom Domain Worker route, `www` canonical redirect, and **Full (Strict)** SSL.
3. **Production Worker Secrets Not Set (`Blocker`):** Run `wrangler secret put SESSION_SECRET` cleanly in Cloudflare before first deploy.
4. **Placeholder Shop & Disabled Live Payments (`Intentional Safety Gate`):** Shop uses placeholder SKUs/prices ([0002_seed_shop_catalog.sql](../migrations/0002_seed_shop_catalog.sql)) and `LIVE_PAYMENTS_ENABLED="false"` (`PAYMENT_PROVIDER="unconfigured"`) until Bort Studios chooses a payment provider and webhook secret.
5. **Game-Server Consumer Not Connected (`Intentional Gate`):** `GAME_INTEGRATION_ENABLED="false"` until Bort Studios implements S2S signing/polling and completes staging tests.
6. **Social Links & Initial Owner Setup (`Pre-Launch Operational`):** Verify final Discord/TikTok/YouTube links in [site.ts](../src/config/site.ts), register initial Owner via temporary `ADMIN_BOOTSTRAP_EMAILS`, enroll TOTP MFA, and clear `ADMIN_BOOTSTRAP_EMAILS` immediately.
