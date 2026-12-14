# Global Era Roleplay — Official Website & Backend

Official multilingual website, Citizen portal, Web Shop, Checkout/Webhook system, Bort Studios Staff Administration Dashboard (`/admin`), and Website-to-Game Server Fulfillment Queue for **Global Era Roleplay (Bort Studios)**.

> **Current Release & Deployment Posture:**
> - **Deployment Status:** Engineered for single-origin **Cloudflare Workers + Static Assets + D1**. No live production site or custom domain is published yet (remote D1 `database_id` and DNS routing remain **TODO** in [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md); zero sensitive internal API links are exposed).
> - **Payments:** Placeholder D1 storefront active; **live payments remain disabled** (`LIVE_PAYMENTS_ENABLED="false"`, `PAYMENT_PROVIDER="unconfigured"` in [wrangler.jsonc](./wrangler.jsonc)) until a payment provider is chosen and integrated.
> - **Game Server Fulfillment:** Website-side S2S API and queue exist in code and migrations, and remain **disabled by default** (`GAME_INTEGRATION_ENABLED="false"`) until configured and verified with Bort Studios game developers.

---

## Documentation Index

| Document | Audience & Scope |
|---|---|
| [README.md](./README.md) | Overview, tech stack, folder map, local setup, responsibilities split, and project roadmap |
| [docs/API_DOCUMENTATION.md](./docs/API_DOCUMENTATION.md) | Complete HTTP API contract (Public, Citizen Auth, Shop, Checkout, Admin RBAC/MFA/CMS, and S2S Game APIs) |
| [docs/GAME_INTEGRATION.md](./docs/GAME_INTEGRATION.md) | S2S game-server fulfillment protocol, HMAC signing, idempotency, retries, and Bort Studios game developer checklist |
| [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) | Cloudflare Workers & D1 setup, migrations, secrets, domain/hosting **TODOs**, maintenance, and testing workflows |
| [docs/SECURITY.md](./docs/SECURITY.md) | Auth, TOTP MFA, RBAC, webhook verification, S2S replay protection, rate limits, secrets, and D1 backup procedures |

---

## Screenshots & Previews

| Landing & Closed Beta Overview | World Districts & Navigation |
|---|---|
| ![Hero & Beta Overview](./docs/previews/hero.png) | ![World Districts](./docs/previews/world.png) |

| Web Shop Storefront Preview | Citizen Profile Settings & Security |
|---|---|
| ![Web Shop Storefront](./docs/previews/shop.png) | ![Citizen Profile Settings](./docs/previews/profile-settings.png) |

<details>
<summary>Footer & Bort Studios Attribution Preview</summary>

![Footer & Bort Studios Lockup](./docs/previews/footer.png)

</details>

---

## 1. Project Overview & Technology Stack

### Core Capabilities
- **Public Showcase & Multilingual Landing Page (`/`):** Hero, demo trailer showcase, City Pillars, categorized Dev Blog previews (synced optionally with CMS overrides), Beta Test ("Coming Soon") briefing, Discord/TikTok/YouTube channels, Press Kit modal, and 6-language UI (`en`, `es`, `fr`, `pt`, `de`, `tr`).
- **Citizen Accounts & Mandatory Game ID (`/api/auth/*`, `/api/profile*`):** PBKDF2-SHA256 authentication with `HttpOnly` cookie sessions (`ge_rp_sid`), mandatory unique `externalPlayerId` at signup, direct display name/platform updates, and multi-step verified email & in-game ID changes.
- **Web Shop & Sandbox Checkout (`/shop`, `/shop/checkout`, `/shop/orders`, `/shop/orders/:id`):** Category filtering, search/sorting, product detail modal, profile-scoped cart (`ge_rp_shop_cart:<userId>`), server-priced checkout ledger, idempotent order creation, retry/cancel flows, and webhook settlement verification.
- **Staff Admin Dashboard (`/admin`):** Lazy-loaded staff portal enforcing role-based permissions (`owner`, `admin`, `catalog_manager`, `support_agent`, `content_editor`), optional TOTP Multi-Factor Authentication, Shop Catalog CRUD, Order & Delivery management, Announcement/Dev Blog CMS controls, Staff RBAC assignment, and an immutable Audit Log.
- **Private Game-Server Fulfillment Queue (`/api/game/*`):** HMAC-SHA256 authenticated S2S polling, atomic lease claiming, idempotent reward acknowledgments, offline-player deferrals, exponential outage retries, and failure audit logs.

### Technology Stack

| Layer | Technology / Package | Version / Detail |
|---|---|---|
| Frontend UI | React + TypeScript | `react` `^19.3.1`, `typescript` `^7.0.2` |
| Styling & Icons | Tailwind CSS + Lucide React | `tailwindcss` `^4.3.5`, `@tailwindcss/vite` `^4.3.5`, `lucide-react` `^1.89.0` |
| Build & Dev Server | Vite + React Plugin | `vite` `^8.4.2`, `@vitejs/plugin-react` `^6.3.1` |
| Edge API & Static Hosting | Cloudflare Workers | Module Worker (`worker/index.ts`) + `ASSETS` SPA fallback (`wrangler.jsonc`) |
| Database | Cloudflare D1 (SQLite) | Binding `DB` -> `global-era-rp-db` (`migrations/`) |
| Testing | Vitest + Cloudflare Vitest Pool | `vitest` `^5.1.2`, `@cloudflare/vitest-plugin` `^1.11.3` |
| CLI Tooling | Cloudflare Wrangler | `wrangler` `^4.173.1` |

---

## 2. Responsibility Boundary: Website Team vs. Game Server Team

This project separates web commerce/operations from game-engine fulfillment so neither team needs direct access to the other's runtime internals.

| Website Developer Responsibilities | Game Developer Responsibilities (Bort Studios) |
|---|---|
| Public website UI, branding, localization, announcements, and Dev Blog CMS | Generating/exposing each player's authoritative in-game `externalPlayerId` |
| Web Shop catalog, cart, order creation, and server-side price computation | Mapping website `productId` / `productSlug` / `quantity` to in-game entitlements |
| Payment provider checkout adapters & cryptographic webhook verification (`applyVerifiedWebhookEvent`) | Building an HTTPS polling and/or login-triggered client in the game server backend |
| Generating `delivery_queue` rows strictly for verified paid orders (`enqueueVerifiedOrderDeliveries`) | Signing `/api/game/*` S2S requests using canonical HMAC-SHA256 + unique per-request nonces |
| Enforcing atomic claim leases, S2S HMAC/replay checks, retry backoff, and idempotency keys | Storing `deliveryId` / `orderItemId` idempotency records inside the game database transaction |
| Staff `/admin` RBAC, TOTP MFA, audit logging, and Cloudflare hosting/D1 backups | Reporting delivery outcome (`/ack`), offline status (`/fail` `player_offline`), or outages (`/fail` `temporary_outage`) |

> **Important:** The website backend **never** assumes a game engine (FiveM, Unreal, Unity, custom mobile/PC) or emits game-specific grant commands. All game rewards execute inside the Bort Studios server only after claiming an item from `/api/game/deliveries/:deliveryId/claim`.

---

## 3. Folder Structure & Key Source Files

```text
global era rp/
├── docs/                              # Technical handbooks (API, Game S2S, Deployment, Security)
├── migrations/                        # Sequential non-destructive D1 SQL migrations
│   ├── 0001_initial_schema.sql        # users, player_profiles, sessions, products, orders, order_items, payment_attempts, webhook_events, rate_limits
│   ├── 0002_seed_shop_catalog.sql     # Sample placeholder Web Shop catalog rows (INSERT OR IGNORE)
│   ├── 0003_admin_rbac_mfa_cms.sql    # orders delivery cols, sessions mfa col, staff_assignments, user_mfa, announcements, overrides, audit logs
│   ├── 0004_devblog_news_cms.sql      # devblog_overrides table (empty by default)
│   ├── 0005_game_fulfillment_queue.sql# delivery_queue, delivery_logs, game_s2s_replays
│   └── 0006_shop_bundle_visuals.sql   # Dedicated /images/shop/*.webp visuals for non-coin special bundles
├── public/                            # Static brand assets, videos, Dev Blog images & Shop images
├── src/
│   ├── App.tsx                        # Client-side router (/shop, /shop/checkout, /shop/orders, /admin, /) & global state
│   ├── components/                    # Public homepage sections, AuthModal, AnnouncementBanner, Navbar, Footer
│   │   ├── admin/                     # Protected Admin UI (Overview, Products, Orders, Content, Staff, Audit, MFA, ConfirmDialog)
│   │   └── shop/                      # ShopPage, CartDrawer, ProductCard, ProductDetailModal, CheckoutPage, OrderConfirmationPage, PurchaseHistoryPage
│   ├── config/
│   │   ├── site.ts                    # Public site branding, Dev Blog entries, Beta copy, socials
│   │   └── shop.ts                    # Shop types, categories, placeholder disclaimers, catalog fetcher
│   ├── i18n/                          # Main translations (6 languages) & shop translations
│   └── lib/api.ts                     # Frontend fetch client (contains zero admin/game secrets or /api/game paths)
├── test/
│   ├── apply-migrations.ts            # Applies D1 migrations before Vitest Miniflare runs
│   ├── api.test.ts                    # Auth, rate limits, profile linking, catalog, order ownership & webhook tests
│   ├── admin.test.ts                  # RBAC, privilege escalation prevention, TOTP MFA, CMS & audit log tests
│   └── game-integration.test.ts       # Game queue disabled gate, HMAC/replay security, claims, acks, defers, backoff & lease tests
├── worker/
│   ├── index.ts                       # Cloudflare Worker entrypoint & /api/* router + ASSETS delegation
│   ├── types.ts                       # Database row & API domain types
│   ├── lib/
│   │   ├── crypto.ts                  # PBKDF2-SHA256, HMAC-SHA256, SHA-256, constant-time equality, webhook signing
│   │   ├── deliveryQueue.ts           # Enqueueing, admin/profile queue sync, delivery_logs helper
│   │   ├── gameAuth.ts                # S2S HMAC signature verification, timestamp skew check, nonce replay guard
│   │   ├── http.ts                    # JSON helpers, bounded body reader, HttpOnly cookie builder
│   │   ├── rateLimit.ts               # D1-backed sliding window rate limiter
│   │   ├── rbac.ts                    # Staff roles, permission resolution, audit log recorder
│   │   ├── totp.ts                    # RFC 6238 TOTP & AES-GCM encrypted secret / recovery code helpers
│   │   └── validation.ts              # Input validators (email, username, password, externalPlayerId, cart, idempotencyKey)
│   ├── payments/adapter.ts            # PaymentProviderAdapter, UnconfiguredPaymentProvider & SandboxPaymentProvider
│   └── routes/                        # Route handlers: admin.ts, auth.ts, content.ts, gameDeliveries.ts, orders.ts, profile.ts, shop.ts, webhooks.ts
├── .dev.vars.example                  # Local secrets & flags template
├── tsconfig.json / tsconfig.worker.json
├── vite.config.ts                     # Vite SPA config + /api proxy -> http://127.0.0.1:8787
├── vitest.config.ts                   # Miniflare D1 test environment bindings
└── wrangler.jsonc                     # Cloudflare Workers & D1 configuration
```

---

## 4. Environment Variables

Local development uses `.dev.vars` (gitignored; copy from [.dev.vars.example](./.dev.vars.example)). Production secrets must be stored via `npx wrangler secret put <KEY>`. Non-secret defaults live in [wrangler.jsonc](./wrangler.jsonc).

| Variable | Kind | Default (`wrangler.jsonc` / Example) | Purpose |
|---|---|---|---|
| `SESSION_SECRET` | Secret | `replace-with-local-random-secret` | Signs cookie lookups (`hmacSha256Hex`) and derives the AES-GCM key encrypting `user_mfa` TOTP secrets |
| `PAYMENT_WEBHOOK_SECRET` | Secret | `replace-with-local-sandbox-webhook-secret` | Verifies webhook signatures (used locally/tests by `SandboxPaymentProvider`; production provider secret when integrated) |
| `PAYMENT_PROVIDER` | Var | `"unconfigured"` (`"sandbox"` locally) | Selects payment adapter (`unconfigured` or `sandbox`) |
| `LIVE_PAYMENTS_ENABLED` | Var | `"false"` | Safety kill-switch keeping live payment processing disabled |
| `SANDBOX_MODE` | Var | `"false"` (`"true"` locally) | Enables `/api/sandbox/*` webhook simulation, `?simulate=` catalog modes, and sandbox fulfillment testing |
| `ADMIN_BOOTSTRAP_EMAILS` | Var/Secret | `""` | Comma-separated lowercase emails auto-assigned `owner` upon register/login; clear after bootstrapping owners |
| `GAME_INTEGRATION_ENABLED` | Var | `"false"` | Master gate for `/api/game/*` endpoints (`503 GAME_INTEGRATION_DISABLED` unless `"true"`) |
| `GAME_SERVER_HMAC_SECRET` | Secret | `""` (min 24 chars when active; 64 hex recommended) | Primary S2S HMAC-SHA256 signing secret shared with Bort Studios game server |
| `GAME_SERVER_HMAC_SECRET_NEXT` | Secret | `""` | Optional overlapping secondary S2S secret used during zero-downtime key rotation |
| `GAME_SERVER_KEY_ID` | Var | `"gs_key_v1"` | Operational key identifier tag |

| `ALLOWED_ORIGINS` | Var | `""` | Optional comma-separated additional allowed HTTPS origins (`https://...`); same-origin requests are always allowed |

> **Never prefix any secret with `VITE_`** — Vite exposes `VITE_*` variables directly to browser JS. Placeholder templates live in both [.env.example](./.env.example) and [.dev.vars.example](./.dev.vars.example).

---

## 5. GitHub Download, Installation & Local Development

### Prerequisites
- Git, Node.js (LTS v20+ or v22+ recommended for Wrangler v4 & Vite v8), and `npm`
- Cloudflare Wrangler CLI (included in `devDependencies`)

### Obtain the Repository (Private GitHub Repo)
- **Option 1 — Git Clone (Recommended):**
  ```bash
  # HTTPS
  git clone https://github.com/cishya/global-era-rp-website.git
  # Or SSH
  git clone git@github.com:cishya/global-era-rp-website.git
  cd global-era-rp-website
  ```
- **Option 2 — GitHub ZIP Download:**
  Open your private GitHub repository -> click **Code** -> **Download ZIP**, extract locally, then open a terminal inside the extracted folder.

### Setup & Run Locally

1. **Install dependencies cleanly:**
   ```bash
   npm ci
   ```

2. **Configure local Worker variables:**
   Copy [.dev.vars.example](./.dev.vars.example) (or [.env.example](./.env.example) reference) to `.dev.vars`:
   ```bash
   cp .dev.vars.example .dev.vars
   ```
   Edit `.dev.vars` and replace `SESSION_SECRET` and `PAYMENT_WEBHOOK_SECRET` with strong local random values. Optionally set `ADMIN_BOOTSTRAP_EMAILS=you@example.com` if testing initial Owner setup for `/admin`.

3. **Initialize the local D1 database:**
   ```bash
   npm run db:migrate:local
   ```

4. **Start local development:**
   - **Option A — Hot-reloading Vite UI + Worker API:**
     ```bash
     # Terminal 1: Local Cloudflare Worker + D1
     npx wrangler dev --port 8787

     # Terminal 2: Vite frontend dev server (proxies /api/* -> 127.0.0.1:8787)
     npm run dev
     ```
   - **Option B — Production-identical local build & start (`./dist` + Worker + D1):**
     ```bash
     npm run build
     npm run start
     ```
     Open `http://127.0.0.1:4173`.

5. **Run full verification (`typecheck`, automated tests, and Wrangler dry-run bundle):**
   ```bash
   npm run verify
   ```

---

## 6. Available NPM Scripts

From [package.json](./package.json):

| Script | Command | Purpose |
|---|---|---|
| `npm run dev` | `vite` | Starts Vite frontend dev server (proxies `/api` to `http://127.0.0.1:8787`) |
| `npm run build` | `npm run typecheck && vite build` | Type-checks frontend + Worker and compiles production assets into `dist/` |
| `npm run start` | `wrangler dev --port 4173` | Serves built `dist/` static site + Worker API + D1 cleanly on one port |
| `npm run typecheck` | `tsc --noEmit && tsc -p tsconfig.worker.json --noEmit` | Type-checks frontend and Worker/test workspaces |
| `npm test` | `vitest run` | Executes all Cloudflare Miniflare + D1 Vitest suites |
| `npm run verify` | `npm run typecheck && npm test && npm run deploy:dry-run` | Runs typecheck, tests, and Cloudflare bundle dry-run together |
| `npm run deploy:dry-run` | `npm run build && wrangler deploy --dry-run --outdir .wrangler/dry-run` | Validates Worker + Assets deployability without touching remote Cloudflare |
| `npm run db:migrate:local` | `wrangler d1 migrations apply global-era-rp-db --local` | Applies pending SQL migrations to `.wrangler/state/v3/d1` |
| `npm run db:migrate:remote` | `wrangler d1 migrations apply global-era-rp-db --remote` | Applies pending SQL migrations to remote production D1 (requires `database_id`) |
| `npm run preview` | `vite preview --port 4173` | Previews static `dist/` build without `/api` Worker backend |

---

## 7. Studio Handoff Checklist & Known Blockers

Before deploying to Bort Studios' custom domain or turning on real commerce/game rewards, complete these external items (full runbook in [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md)):

- [ ] **Cloudflare D1 Database:** Create remote `global-era-rp-db`, add `database_id` to [wrangler.jsonc](./wrangler.jsonc), and run `npm run db:migrate:remote`.
- [ ] **Custom Domain & DNS:** Bind Bort Studios' domain on Cloudflare (**Full Strict SSL**, canonical `www` -> apex redirect), and set `ALLOWED_ORIGINS` if multiple hostnames are used.
- [ ] **Production Secrets:** Set `SESSION_SECRET` (and `PAYMENT_WEBHOOK_SECRET`, `GAME_SERVER_HMAC_SECRET` when ready) via `npx wrangler secret put` — keep `SANDBOX_MODE="false"` and `ADMIN_BOOTSTRAP_EMAILS=""` after initial Owner registration & TOTP MFA enrollment.
- [ ] **Payment Provider & Catalog:** Choose a live gateway, implement its `PaymentProviderAdapter` in [adapter.ts](./worker/payments/adapter.ts), enable `LIVE_PAYMENTS_ENABLED` only after webhook sandbox verification, and replace placeholder products/prices from [0002_seed_shop_catalog.sql](./migrations/0002_seed_shop_catalog.sql).
- [ ] **Bort Studios Game Integration:** Build the game-server poller/claimer and transaction ledger per [docs/GAME_INTEGRATION.md](./docs/GAME_INTEGRATION.md), test against staging, and then set `GAME_INTEGRATION_ENABLED="true"`.
- [ ] **Social URLs & Operational Hardening:** Verify Discord/TikTok/YouTube URLs in [site.ts](./src/config/site.ts) and set up scheduled `wrangler d1 export` backups per [docs/SECURITY.md](./docs/SECURITY.md).

---

## 8. Known Limitations & Pending Work (`TODO`)

1. **Payment Provider Integration (`TODO`):** [adapter.ts](./worker/payments/adapter.ts) enforces `livePaymentsEnabled: false` (`requiresProviderSelection: true`) regardless of environment variables until a live payment gateway adapter (e.g., Stripe, Tebex, Checkout provider) is explicitly chosen, coded, and verified.
2. **Placeholder Web Shop Catalog (`TODO`):** [0002_seed_shop_catalog.sql](./migrations/0002_seed_shop_catalog.sql) seeds sample placeholder SKUs (`is_placeholder = 1`) and prices (`USD (Sample)`) pending final pricing and catalog sign-off.
3. **Bort Studios Game-Server Consumer (`TODO`):** The website API (`/api/game/*`) and `delivery_queue` are complete and tested in sandbox/Vitest, while the game server polling client, player ID issuance flow, product-to-entitlement mapper, and in-game DB ledger remain for the Bort Studios game team to implement.
4. **Remote Cloudflare Provisioning & Domain Routing (`TODO`):** `wrangler.jsonc` does not yet specify a remote `database_id` for `global-era-rp-db` or custom domain `routes`; deploying to production requires creating/binding the remote D1 database, applying migrations `--remote`, provisioning production secrets, and binding DNS (see [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md)).
5. **Social Channel URLs & Beta Trailer Notice:** Default social links in [site.ts](./src/config/site.ts) (`discord.gg/globalerarp`, `@globalerarp`) should be verified before launch. No password-reset email provider or user registration CAPTCHA/Turnstile widget is implemented yet (`TODO` if required for open public traffic).
6. **Delivery Queue UI Visibility (`TODO`):** `/admin` manages `orders.delivery_status`, while granular `delivery_queue` retries/`delivery_logs` inspection currently occurs via D1 or `/api/game/*`; any future read-only Admin monitoring view must remain separate from S2S endpoints and credentials.
