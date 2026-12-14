# Game Server Integration Contract (Bort Studios)

This document defines the website-side server-to-server (S2S) fulfillment queue, HMAC authentication, idempotency model, error/retry behavior, and the game-side responsibilities required for **Bort Studios** game developers.

> **Integration Gate:**
> All `/api/game/*` endpoints are **disabled by default** (`GAME_INTEGRATION_ENABLED="false"` in [wrangler.jsonc](../wrangler.jsonc)) and return `503 GAME_INTEGRATION_DISABLED` until credentials are configured and staging tests are completed with Bort Studios developers.

---

## 1. Responsibility Boundary

### Website Developer Responsibilities (Implemented)
- Persists player accounts (`users`) and required linked in-game IDs (`player_profiles.external_player_id`, captured at registration).
- Computes authoritative checkout pricing from D1 `products` and creates `orders` / `order_items`.
- Accepts payment settlement **strictly** through verified server webhook callbacks ([webhooks.ts](../worker/routes/webhooks.ts)).
- Automatically inserts immutable fulfillment work items into `delivery_queue` (`UNIQUE(order_item_id)`) only after `status = 'paid'`, `payment_status = 'paid'`, and `paid_at` are verified.
- Exposes authenticated S2S polling, atomic lease claim, idempotent ack, and retry/defer endpoints (`/api/game/*`).
- Backfills/updates `player_identifier` automatically if a player links or updates their `externalPlayerId` via verified profile steps ([profile.ts](../worker/routes/profile.ts)).
- Synchronizes `/admin` staff hold/cancel/manual-delivery actions into `delivery_queue` ([admin.ts](../worker/routes/admin.ts)).

### Game Developer Responsibilities (Bort Studios — `TODO` on Game Server)
1. Issue or authenticate each player's canonical `externalPlayerId` string (`3-64` chars matching `^[A-Za-z0-9_.:#-]+$`) so players enter it during website account registration (and can update it via `/orders` Citizen Profile verified steps).
2. Maintain an authoritative mapping table on the game server translating website `productId` / `productSlug` + `quantity` into in-game rewards (without trusting any client input).
3. Implement an S2S HTTP client signing requests with HMAC-SHA256 + unique per-request `X-GE-Nonce` and loading secrets solely from server-side config/vaults (supporting key rotation).
4. Implement a scheduled background poller (`GET /api/game/deliveries/pending`) and/or a player-login lookup (`?playerIdentifier=<ID>`) that claims deliveries (`POST /claim`) **before** applying rewards.
5. Enforce **local transactional idempotency** in the game database keyed by `deliveryId` (or `orderItemId`) inside the same DB transaction that credits the player's inventory/currency, preventing duplicate rewards if a server node crashes before `/ack`.
6. Call `POST /ack` after local reward commit (retrying network timeouts with fresh nonces and the same deterministic `acknowledgmentKey`), or call `POST /fail` (`player_offline`, `player_not_linked`, `temporary_outage`, `engine_error`, `permanent_rejection`).
7. Complete end-to-end staging tests against a test shard before enabling `GAME_INTEGRATION_ENABLED="true"` in production.

---

## 2. Eligibility Rules & Database Tables

Implemented in [0005_game_fulfillment_queue.sql](../migrations/0005_game_fulfillment_queue.sql):

- **`delivery_queue`:** One row per purchased `order_items` row (`order_item_id UNIQUE`), storing `order_id`, `user_id`, `product_id`, `product_slug`, `product_name`, `quantity`, `ge_coins_total`, `target_handle`, `player_identifier`, `is_sandbox`, `delivery_status` (`pending | claimed | deferred | failed | delivered | hold | canceled`), `attempt_count`, `max_attempts` (`10`), `claimed_by_server`, `claim_token`, `lease_expires_at`, `next_retry_at`, `last_error_code`, `last_error_message`, `acknowledgment_key` (`UNIQUE`), `game_tx_id`, `delivered_by_server`, and `delivered_at`.
- **`delivery_logs`:** Append-only lifecycle log recording `enqueued`, `claimed`, `deferred`, `failed`, `delivered`, `requeued`, `held`, and `canceled` transitions along with `server_id`, `attempt_number`, `error_code`, and `error_message`.
- **`game_s2s_replays`:** Tracks `nonce_key` (`${serverId}:${nonce}`) and `expires_at` to reject wire replay attacks.

### Payment Eligibility Guard
- Unpaid (`unconfigured`, `pending`), `failed`, `canceled`, and `refunded` orders **never** enter `delivery_queue`.
- Sandbox test orders carry `is_sandbox = 1` (`orders.is_demo = 1`) and are invisible (`GET /pending` filters them out, `POST /claim` returns `403 SANDBOX_DELIVERY_DISABLED`) unless `SANDBOX_MODE === "true" && LIVE_PAYMENTS_ENABLED !== "true"`.

---

## 3. Server-to-Server Authentication (`worker/lib/gameAuth.ts`)

Every `/api/game/*` request must include these HTTP headers over HTTPS:

| Header | Format / Rule | Rejection on Failure |
|---|---|---|
| `X-GE-Server-Id` | Node/shard identifier matching `^[A-Za-z0-9._:-]{2,64}$` | `401 INVALID_SERVER_ID` |
| `X-GE-Timestamp` | Integer UTC Unix epoch seconds (`9-12` digits), within **±300s** | `401 INVALID_TIMESTAMP` / `EXPIRED_TIMESTAMP` |
| `X-GE-Nonce` | Fresh CSPRNG URL-safe token (`^[A-Za-z0-9_-]{16,128}$`) per HTTP request | `401 INVALID_NONCE` / `401 REPLAY_DETECTED` |
| `X-GE-Signature` | `v1=<64-lowercase-hex-hmac-sha256>` | `401 INVALID_SIGNATURE` |
| `X-GE-Key-Id` *(optional)* | Operational key slot label (max `64` chars, e.g. `gs_key_v1`) | Logged/returned only |

### Canonical String-to-Sign

Construct the UTF-8 string joined by literal newline (`\n`):

```text
<X-GE-Timestamp>
<X-GE-Nonce>
<X-GE-Server-Id>
<UPPERCASE_HTTP_METHOD>
<URL_PATHNAME_PLUS_QUERY>
<LOWERCASE_HEX_SHA256_OF_RAW_REQUEST_BODY>
```

For `GET` requests with an empty body, `SHA256("")` = `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`.

Reference signing logic in [gameAuth.ts](../worker/lib/gameAuth.ts) (`signGameS2SRequest`):
```ts
const bodyHash = sha256Hex(rawBody); // UTF-8 SHA-256 hex
const canonical = `${timestamp}\n${nonce}\n${serverId}\n${method.toUpperCase()}\n${pathWithQuery}\n${bodyHash}`;
const signature = `v1=${hmacSha256Hex(GAME_SERVER_HMAC_SECRET, canonical)}`;
```

### Zero-Downtime Credential Rotation
1. Generate a new 32+ byte secret (`openssl rand -hex 32`; minimum enforced secret length is 24 characters).
2. Add the new secret to the Worker's overlap slot:
   ```bash
   npx wrangler secret put GAME_SERVER_HMAC_SECRET_NEXT
   ```
   The Worker verifies incoming signatures against both `GAME_SERVER_HMAC_SECRET` (`matchedSecretSlot: "primary"`) and `GAME_SERVER_HMAC_SECRET_NEXT` (`matchedSecretSlot: "next"`) in constant time.
3. Update game server shards to sign with the new secret and verify `/api/game/health` reports `"keySlot": "next"`.
4. Promote the new secret to primary and remove `_NEXT`:
   ```bash
   npx wrangler secret put GAME_SERVER_HMAC_SECRET
   npx wrangler secret delete GAME_SERVER_HMAC_SECRET_NEXT
   ```

---

## 4. API Endpoints & Request/Response Examples

### A. `GET /api/game/health`
Connectivity check confirming S2S auth, active secret slot, sandbox mode, and queue counts.

**Response (`200 OK`):**
```json
{
  "ok": true,
  "integrationEnabled": true,
  "serverId": "prod-eu-shard-01",
  "keySlot": "primary",
  "allowSandboxFulfillment": false,
  "queueSummary": {
    "pending": 2,
    "claimed": 1,
    "deferred": 0,
    "failed": 0,
    "delivered": 14,
    "hold": 0,
    "canceled": 0
  },
  "serverTime": "2026-12-13T18:00:00.000Z"
}
```

### B. `GET /api/game/deliveries/pending`
Retrieves verified purchases eligible to claim (new `pending` rows, `deferred`/`failed` rows whose `nextRetryAt <= now` and `attemptCount < maxAttempts`, and `claimed` rows whose `leaseExpiresAt <= now`).

- **Query parameters:**
  - `limit` *(optional, integer `1..100`, default `25`)*
  - `playerIdentifier` *(optional exact filter on resolved linked `external_player_id`)*
  - `orderId` *(optional filter)*

**Example Request:**
`GET /api/game/deliveries/pending?playerIdentifier=GERP-PLR-9941&limit=10`

**Response (`200 OK`):**
```json
{
  "deliveries": [
    {
      "deliveryId": "dlv_2f1c9a0e-7b4d-4d0e-9a81-112233445566",
      "orderId": "ord_91a2b3c4d5e6f70819",
      "orderItemId": "oi_2f1c9a0e-7b4d-4d0e-9a81-112233445566",
      "userId": "usr_7d12e3f4-1111-2222-3333-444455556666",
      "playerIdentifier": "GERP-PLR-9941",
      "playerLinkStatus": "linked",
      "targetHandle": "@CitizenOne",
      "productId": "ge-coins-starter",
      "productSlug": "ge-coins-starter-pouch",
      "productName": "GE Coins — Starter Pouch (Sample)",
      "quantity": 2,
      "geCoinsTotal": 1000,
      "deliveryStatus": "pending",
      "attemptCount": 0,
      "maxAttempts": 10,
      "claimedByServer": null,
      "leaseExpiresAt": null,
      "nextRetryAt": null,
      "lastErrorCode": null,
      "lastErrorMessage": null,
      "acknowledgmentKey": null,
      "gameTxId": null,
      "deliveredByServer": null,
      "deliveredAt": null,
      "isSandbox": false,
      "paidAt": "2026-12-13T17:58:10.000Z",
      "createdAt": "2026-12-13T17:58:10.120Z",
      "updatedAt": "2026-12-13T17:58:10.120Z",
      "claimableReason": "ready"
    }
  ],
  "count": 1,
  "allowSandboxFulfillment": false,
  "serverTime": "2026-12-13T18:00:05.000Z"
}
```
Note `claimableReason` is `"ready"`, `"lease_expired"`, `"defer_cooldown_elapsed"`, or `"retry_cooldown_elapsed"`.

### C. `POST /api/game/deliveries/:deliveryId/claim`
Atomically acquires an exclusive claim lease (`clm_...`) on one delivery item (`UPDATE ... WHERE ... RETURNING`). Increments `attemptCount` by 1 and updates parent `orders.delivery_status` from `pending` to `queued`.

**Optional Request Body:**
```json
{
  "leaseSeconds": 120
}
```
*(Clamped `30..600` seconds; defaults to `120`.)*

**Success (`200 OK`):**
```json
{
  "claimed": true,
  "claimToken": "clm_a98b76c5d4e3f2109876543210fedcba",
  "leaseExpiresAt": "2026-12-13T18:02:05.000Z",
  "delivery": { "...": "SerializedGameDelivery with deliveryStatus='claimed', attemptCount=1" }
}
```

**Conflict Responses (`403` / `404` / `409`):**
- `404 DELIVERY_NOT_FOUND`
- `403 SANDBOX_DELIVERY_DISABLED`
- `409 ALREADY_CLAIMED` (another shard holds an unexpired lease)
- `409 ALREADY_DELIVERED`
- `409 PAYMENT_NOT_VERIFIED`
- `409 DELIVERY_NOT_ELIGIBLE` (admin `hold` or `canceled`)
- `409 RETRY_COOLDOWN_ACTIVE` (`nextRetryAt` in future)
- `409 MAX_ATTEMPTS_EXCEEDED`

### D. `POST /api/game/deliveries/claim` (Batch Claim)
Atomically claims up to `25` items by explicit IDs or query filter without failing the whole batch if one row was already claimed.

**Request Body:**
```json
{
  "deliveryIds": ["dlv_item1", "dlv_item2"],
  "leaseSeconds": 120
}
```
Or poll-and-claim by player/batch limit:
```json
{
  "playerIdentifier": "GERP-PLR-9941",
  "limit": 10,
  "leaseSeconds": 120
}
```

**Response (`200 OK`):**
```json
{
  "claimed": [
    { "claimToken": "clm_...", "leaseExpiresAt": "...", "delivery": { "..." : "..." } }
  ],
  "skipped": [
    {
      "deliveryId": "dlv_item2",
      "code": "ALREADY_CLAIMED",
      "message": "Delivery item is already claimed...",
      "currentStatus": "claimed"
    }
  ],
  "leaseSeconds": 120,
  "serverTime": "2026-12-13T18:00:05.000Z"
}
```

### E. `POST /api/game/deliveries/:deliveryId/ack`
Marks a claimed delivery permanently `delivered`. **Call only after committing the reward in the game server's database.**

**Request Body:**
```json
{
  "claimToken": "clm_a98b76c5d4e3f2109876543210fedcba",
  "acknowledgmentKey": "ack_ord_91a2b3_item1_tx00912",
  "gameTxId": "ledger-eu-000912",
  "deliveredNote": "Credited 1000 GE Coins on shard eu-01"
}
```
- `acknowledgmentKey`: Required (`8..128` chars), unique across all deliveries.

**Initial Ack Response (`200 OK`):**
```json
{
  "acknowledged": true,
  "idempotent": false,
  "alreadyDelivered": false,
  "delivery": { "...": "deliveryStatus='delivered', claimToken cleared" }
}
```
When all items sharing the same `orderId` are `delivered`, parent `orders.delivery_status` automatically updates to `"delivered"` with `delivered_at`.

**Idempotent Retry Response (`200 OK`):**
If a game node retries `POST /ack` using a **fresh signed request (new `X-GE-Nonce`)** and the **identical `acknowledgmentKey`** (e.g., after an HTTP response timeout):
```json
{
  "acknowledged": true,
  "idempotent": true,
  "alreadyDelivered": true,
  "delivery": { "...": "deliveryStatus='delivered'" }
}
```
Sending a *different* `acknowledgmentKey` on an already delivered item returns `409 ALREADY_DELIVERED`.

### F. `POST /api/game/deliveries/:deliveryId/fail`
Releases the active lease when fulfillment cannot complete yet, scheduling retries or admin review while appending full error diagnostics to `delivery_logs`.

**Request Body:**
```json
{
  "claimToken": "clm_a98b76c5d4e3f2109876543210fedcba",
  "reason": "player_offline",
  "errorCode": "PLAYER_OFFLINE",
  "errorMessage": "Target citizen is currently offline across active shards.",
  "retryAfterSeconds": 180
}
```

| `reason` | Next `deliveryStatus` | `attemptCount` Behavior | Backoff / Scheduling |
|---|---|---|---|
| `player_offline` | `deferred` | **Refunded (`-1`)** so offline waits never exhaust retries | `retryAfterSeconds` (`5..3600s`, default `120s`) |
| `player_not_linked` | `deferred` | **Refunded (`-1`)**; also auto-promotes immediately if player links ID on website | `retryAfterSeconds` (`5..3600s`, default `120s`) |
| `temporary_outage` | `failed` | Kept incremented (up to `maxAttempts = 10`) | `retryAfterSeconds` (`5..86400s`) or `min(3600, 30 * 2^(attempt-1))`s |
| `engine_error` | `failed` | Kept incremented (up to `maxAttempts = 10`) | `retryAfterSeconds` (`5..86400s`) or exponential backoff |
| `permanent_rejection` | `hold` | Kept; stops automated retries & tags parent order note | `nextRetryAt = null` (requires `/admin` staff intervention) |

---

## 5. Failure Modes & Crash Recovery Guarantees

- **Offline Player (`player_offline`):** Query `/deliveries/pending?playerIdentifier=...` on login or call `/fail` with `reason: "player_offline"`. Deferred items refund `attemptCount` so a player who logs in days later still receives every item.
- **Unlinked Player (`player_not_linked`):** Legacy orders created before an `externalPlayerId` existed have `playerIdentifier: null, playerLinkStatus: "unlinked"`. Once updated via verified profile steps (`POST /api/profile/player-id`), `delivery_queue.player_identifier` syncs and clears `PLAYER_NOT_LINKED` cooldowns immediately.
- **Game Server Outage / Node Crash:** If a game shard claims an item and crashes before `/ack` or `/fail`, once `leaseExpiresAt` passes (`30..600s`), `/deliveries/pending` exposes the item again (`claimableReason: "lease_expired"`) so a healthy shard reclaims it with a fresh `claimToken` (and any stale late caller holding the old `claimToken` gets `409 CLAIM_TOKEN_MISMATCH`).
- **Automated Test Verification:** [test/game-integration.test.ts](../test/game-integration.test.ts) exercises every state transition above locally on Cloudflare Miniflare + D1.
