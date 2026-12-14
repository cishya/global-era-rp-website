# API Documentation — Global Era RP Backend

All HTTP endpoints live in the Cloudflare Worker ([worker/index.ts](../worker/index.ts)) under `/api/*`. Responses include `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `X-Request-Id`, `Strict-Transport-Security` (over HTTPS), and `Cache-Control: no-store` for JSON responses by default. Browser mutating requests (`POST`, `PUT`, `PATCH`, `DELETE`, excluding HMAC-authenticated `/api/webhooks/*` and `/api/game/*`) verify `Origin` against same-origin / `ALLOWED_ORIGINS` (`403 CORS_ORIGIN_DENIED`).

Error payloads share a standard envelope:
```json
{
  "error": "Human-readable explanation.",
  "code": "MACHINE_READABLE_CODE"
}
```

---

## 1. Health & Readiness Endpoints

### `GET /api/health`
Readiness check confirming D1 connectivity and presence of core schema tables (`users`, `products`, `orders`, `staff_assignments`, `delivery_queue`), plus non-secret payment runtime status.
- **Auth:** Public
- **Response (`200` healthy / `503` degraded):**
  `{ "ok": true, "status": "healthy" | "degraded", "service": "global-era-rp-api", "checks": { "database": "ok" | "unmigrated" | "error", "migrationsReady": boolean }, "paymentRuntime": { "configuredProvider": "unconfigured" | "sandbox", "livePaymentsEnabled": false, "sandboxEnabled": boolean, "requiresProviderSelection": true, "supportedModes": string[] }, "timestamp": string }`

### `GET /api/health/live`
Lightweight liveness probe (zero database query) returning `200 { "ok": true, "status": "alive", "service": "global-era-rp-api", "timestamp": string }`.

---

## 2. Citizen Authentication (`/api/auth/*`)

Cookie sessions use opaque 32-byte tokens stored as HMAC-SHA256 digests (`SESSION_SECRET`) in D1 `sessions`, delivered via `ge_rp_sid` (`HttpOnly; SameSite=Lax; Path=/`, plus `Secure` over HTTPS). TTL is 7 days.

| Method & Path | Rate Limit | Auth | Body | Responses |
|---|---|---|---|---|
| `POST /api/auth/register` | 10 / 300s (IP) | Public | `{ username, email, externalPlayerId (mandatory, 3-64 chars ^[A-Za-z0-9_.:#-]+$), password (min 8), platform ('Mobile' \| 'PC' \| 'Mobile / PC') }` | `201 { authenticated: true, user, profile }` + `Set-Cookie`, `400`, `409 ACCOUNT_EXISTS \| EXTERNAL_PLAYER_ID_TAKEN`, `429` |
| `POST /api/auth/login` | 8 / 300s (IP+email) | Public | `{ email, password (min 6) }` | `200 { authenticated: true, user, profile }` + `Set-Cookie`, `401 INVALID_CREDENTIALS`, `429` |
| `POST /api/auth/logout` | — | Optional Cookie | Empty | `200 { ok: true, authenticated: false }` + expired `Set-Cookie` |
| `GET /api/auth/me` | — | Optional Cookie | — | `200 { authenticated: boolean, user: SafeUser \| null, profile: PlayerProfile \| null }` |

---

## 3. Player Profile & Verified Credential Updates (`/api/profile*`)

| Method & Path | Rate Limit | Auth | Body / Behavior | Responses |
|---|---|---|---|---|
| `GET /api/profile` | — | Required (`401`) | Returns `{ user, profile }` for current session only | `200`, `401` |
| `PATCH /api/profile` | 20 / 300s (user) | Required (`401`) | `{ displayName?, externalPlatform? }`. Saves directly without extra steps; rejects direct `email` or `externalPlayerId` writes (`403 CREDENTIAL_VERIFICATION_REQUIRED`). | `200 { user, profile }`, `400`, `401`, `403`, `429` |
| `POST /api/profile/verify-password` | 8 / 300s (user) | Required (`401`) | `{ currentPassword, target ('email' \| 'playerId') }`. Verifies current PBKDF2 password & issues short-lived HMAC `verificationToken` bound to session + target. | `200 { verified, target, verificationToken, expiresAt }`, `400`, `401`, `429` |
| `POST /api/profile/email` | 10 / 300s (user) | Required (`401`) | `{ verificationToken, newEmail, confirmEmail, confirmed: true }`. Updates `users.email` cleanly. | `200 { ok, user, profile }`, `400`, `401`, `403`, `409 EMAIL_TAKEN`, `429` |
| `POST /api/profile/player-id` | 10 / 300s (user) | Required (`401`) | `{ verificationToken, newExternalPlayerId, confirmExternalPlayerId, confirmed: true }`. Updates `external_player_id`, syncs `delivery_queue.player_identifier` & wakes `PLAYER_NOT_LINKED` defers. | `200 { ok, user, profile }`, `400`, `401`, `403`, `409 EXTERNAL_PLAYER_ID_TAKEN`, `429` |

---

## 4. Public Web Shop Catalog & Site Content

| Method & Path | Auth | Query Params / Behavior | Responses |
|---|---|---|---|
| `GET /api/shop/products` | Public | `?category=all\|currency\|vip\|items\|digital&q=<text>&sort=featured\|price-asc\|price-desc` (plus `&simulate=empty\|error` when `SANDBOX_MODE=true`). Reads active D1 `products`. | `200 { products, paymentRuntime, source: "d1" }`, `400`, `503` (simulated) |
| `GET /api/site/content` | Public | Returns `{ announcements, overrides, devBlogOverrides }` containing only published announcements (`is_published=1`, max 3) and enabled CMS/Dev Blog overrides (`is_enabled=1`). | `200` |

---

## 5. Checkout, Orders & Ownership (`/api/checkout`, `/api/orders/*`)

All order routes strictly require an authenticated session and enforce `order.user_id === session.user.id` (`403 FORBIDDEN` on cross-user access). Cart totals, prices, and GE Coins are always computed server-side from D1 `products`.

| Method & Path | Rate Limit | Request Body / Behavior | Responses |
|---|---|---|---|
| `POST /api/checkout` (alias `POST /api/orders`) | 15 / 300s (user) | `{ items: [{ productId, quantity (1..10) }], targetHandle?, idempotencyKey (8..128 chars) }`. Deduplicates identical `(user_id, idempotency_key)` pairs cleanly. | `201` (new) / `200` (`deduplicated: true`) `{ order, deduplicated, checkoutSession, paymentRuntime }`, `400`, `401`, `429` |
| `GET /api/orders` | — | Lists up to 50 most recent orders belonging to the authenticated user. | `200 { orders, paymentRuntime }`, `401` |
| `GET /api/orders/:orderId` | — | Returns single order with `items` and `attempts` history if owned by caller. | `200 { order, paymentRuntime }`, `401`, `403`, `404` |
| `POST /api/orders/:orderId/retry` | 15 / 300s (user) | `{ idempotencyKey }` Creates next `payment_attempts` row for unpaid/failed/canceled orders. Rejects paid/refunded orders (`409 ORDER_ALREADY_SETTLED`). | `200 { order, deduplicated, checkoutSession, paymentRuntime }`, `400`, `401`, `403`, `404`, `409` |
| `POST /api/orders/:orderId/cancel` | — | Cancels unpaid/pending/failed orders. Rejects paid/refunded orders (`409 CANNOT_CANCEL_PAID`). | `200 { order, paymentRuntime }`, `401`, `403`, `404`, `409` |

---

## 6. Payment Webhooks & Sandbox Simulator

### `POST /api/webhooks/payments/:providerId`
Receives asynchronous payment notifications (e.g., `providerId = sandbox`).
- **Rate Limit:** 60 / 60s per provider + IP.
- **Verification:** Calls `adapter.verifyWebhook(request, rawBody, env)` (`401 INVALID_WEBHOOK_SIGNATURE` on invalid signature or unconfigured provider).
- **Replay Guard:** Stores `provider_event_id` in D1 `webhook_events`; duplicate deliveries return `200 { received: true, duplicate: true }` without mutating state.
- **Fulfillment Enqueue:** Verified `'payment.succeeded'` events atomically update `orders` (`status='paid'`, `payment_status='paid'`) and enqueue `delivery_queue` rows via `enqueueVerifiedOrderDeliveries`.

### `POST /api/sandbox/orders/:orderId/simulate`
Local/test helper signing a synthetic sandbox webhook payload and feeding it through the full `SandboxPaymentProvider.verifyWebhook` -> `applyVerifiedWebhookEvent` pipeline.
- **Gate:** Strictly blocked with `403 SANDBOX_DISABLED` unless `SANDBOX_MODE === "true"` AND `LIVE_PAYMENTS_ENABLED !== "true"`.
- **Auth:** Owner cookie required (`403 FORBIDDEN` if not order owner).
- **Body:** `{ outcome: 'succeeded' | 'failed' | 'canceled', failureReason?, eventId? }`.

---

## 7. Admin & Staff Endpoints (`/api/admin/*`)

Every `/api/admin/*` route enforces `requireStaffAccess()` ([rbac.ts](../worker/lib/rbac.ts)):
1. Authenticated session (`401 UNAUTHENTICATED`).
2. Active entry in `staff_assignments` (`403 STAFF_REQUIRED` for ordinary players).
3. If the staff user has TOTP MFA enabled (`user_mfa.is_enabled = 1`), the current session must have `mfa_verified_at` set (`403 MFA_REQUIRED`), except MFA status/setup/enable/verify routes which allow pending MFA completion.
4. Role holds the exact required permission (`403 INSUFFICIENT_PERMISSION`).

### Staff Roles & Permission Matrix

| Staff Role | Permissions |
|---|---|
| `owner` | `admin:read`, `products:write`, `orders:read`, `orders:fulfill`, `content:write`, `staff:manage`, `audit:read` |
| `admin` | `admin:read`, `products:write`, `orders:read`, `orders:fulfill`, `content:write`, `audit:read` |
| `catalog_manager` | `admin:read`, `products:write` |
| `support_agent` | `admin:read`, `orders:read`, `orders:fulfill` |
| `content_editor` | `admin:read`, `content:write` |

### Admin Route Catalog

| Method & Path | Permission | MFA Verified Required? | Purpose |
|---|---|---|---|
| `GET /api/admin/mfa/status` | `admin:read` | Allowed when pending | Returns `{ mfaEnabled, mfaVerified, verifiedAt }` |
| `POST /api/admin/mfa/setup` | `admin:read` | Allowed when pending | Generates Base32 secret (`AES-GCM` encrypted in D1), `otpauth://` URI & 6 hashed recovery codes |
| `POST /api/admin/mfa/enable` | `admin:read` | Allowed when pending | `{ code }` — verifies 6-digit TOTP and activates MFA + marks session verified |
| `POST /api/admin/mfa/verify` | `admin:read` | Allowed when pending | `{ code }` — accepts 6-digit TOTP or one-time `XXXX-XXXX` recovery code (burned atomically) |
| `POST /api/admin/mfa/disable` | `admin:read` | Yes | `{ code }` — requires valid current 6-digit TOTP authenticator code to disable MFA |
| `GET /api/admin/overview` | `admin:read` | Yes | Live D1 counts (`totalProducts`, `activeProducts`, `totalOrders`, `paidOrders`, `paidSalesCents`, etc.), recent orders & audit logs |
| `GET /api/admin/products` | `admin:read` | Yes | Lists all D1 products (active and archived) |
| `POST /api/admin/products` | `products:write` | Yes | Creates new product; logs `product.create` |
| `PATCH /api/admin/products/:id` | `products:write` | Yes | Updates product fields, `isActive`, `sortOrder`, `includes`, safe `imageUrl`; logs `product.update` |
| `DELETE /api/admin/products/:id` | `products:write` | Yes | Soft-archives (`is_active=0`) if referenced by `order_items`, else deletes; logs action |
| `GET /api/admin/orders` | `orders:read` | Yes | Lists up to 100 stored orders (`?paymentStatus=all\|paid\|pending\|...`) with items & buyer metadata |
| `PATCH /api/admin/orders/:id` | `orders:fulfill` | Yes | `{ deliveryStatus, deliveryNote }` — blocks `delivered` on unpaid orders (`409 CANNOT_DELIVER_UNPAID`) and `queued`/`delivered` on canceled orders (`409 ORDER_CANCELED`); syncs `delivery_queue`; logs `order.delivery_update` |
| `GET /api/admin/content` | `admin:read` | Yes | Lists announcements, `site_cms_overrides`, and `devblog_overrides` |
| `POST /api/admin/content/announcements` | `content:write` | Yes | Creates announcement (`isPublished`, safe URL check); logs `content.announcement_create` |
| `PATCH /api/admin/content/announcements/:id` | `content:write` | Yes | Updates announcement; logs `content.announcement_update` |
| `DELETE /api/admin/content/announcements/:id` | `content:write` | Yes | Deletes announcement; logs action |
| `PATCH /api/admin/content/overrides/:key` | `content:write` | Yes | Updates `hero.betaPill`, `beta.entryTitle`, or `shop.noticeHeadline` (`valueText`, `isEnabled`) |
| `PATCH /api/admin/content/devblog/:id` | `content:write` | Yes | `PUT` also accepted; customizes allowed Dev Blog entry IDs; logs `content.devblog_update` |
| `DELETE /api/admin/content/devblog/:id` | `content:write` | Yes | Removes custom Dev Blog override cleanly reverting to localized defaults; logs `content.devblog_revert` |
| `GET /api/admin/staff` | `staff:manage` | Yes | Lists active/revoked staff assignments (Owner role only by default) |
| `POST /api/admin/staff` | `staff:manage` | Yes | `{ email, staffRole }` — assigns role; protects last active Owner from demotion (`409 LAST_OWNER_PROTECTED`) |
| `DELETE /api/admin/staff/:userId` | `staff:manage` | Yes | Revokes staff access (`is_active=0`); blocks revoking last Owner (`409 LAST_OWNER_PROTECTED`) |
| `GET /api/admin/audit-logs` | `audit:read` | Yes | Returns latest audit log entries (up to 120 most recent rows) |

---

## 8. Website-to-Game Server Endpoints (`/api/game/*`)

All `/api/game/*` routes require `GAME_INTEGRATION_ENABLED === "true"` (`503 GAME_INTEGRATION_DISABLED` otherwise) and S2S HMAC-SHA256 headers (`X-GE-Server-Id`, `X-GE-Timestamp`, `X-GE-Nonce`, `X-GE-Signature`). Full request/response schemas and signing specification are documented in [docs/GAME_INTEGRATION.md](./GAME_INTEGRATION.md).

| Method & Path | Purpose |
|---|---|
| `GET /api/game/health` | Verifies S2S auth/secret slot and returns queue counts by status |
| `GET /api/game/deliveries/pending` | Lists verified eligible items awaiting fulfillment or ready for retry (`?limit=&playerIdentifier=&orderId=`) |
| `POST /api/game/deliveries/:deliveryId/claim` | Atomically leases one item (`claimToken`, `leaseSeconds` 30..600) |
| `POST /api/game/deliveries/claim` | Batch atomic claim by `{ deliveryIds }` (1..25) or `{ playerIdentifier, limit }` |
| `POST /api/game/deliveries/:deliveryId/ack` | Idempotently marks item `delivered` (`claimToken`, `acknowledgmentKey`, `gameTxId?`, `deliveredNote?`) and updates parent order when complete |
| `POST /api/game/deliveries/:deliveryId/fail` | Releases lease & logs defer (`player_offline` / `player_not_linked`), backoff failure (`temporary_outage` / `engine_error`), or admin hold (`permanent_rejection`) |
