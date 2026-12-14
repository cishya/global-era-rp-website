# Security Architecture, Secret Management & Backups

This document summarizes the implemented security controls across the Global Era RP website and API backend, operational key management rules, and recommended backup practices.

---

## 1. Threat Model & Defense-in-Depth Summary

| Surface | Protection Implemented | Source |
|---|---|---|
| Citizen Passwords | Per-user 16-byte CSPRNG salt + `PBKDF2-SHA256` (`100,000` iterations) + constant-time `crypto.subtle.timingSafeEqual` verification; equal-cost dummy verification on missing emails to prevent account enumeration | [crypto.ts](../worker/lib/crypto.ts), [auth.ts](../worker/routes/auth.ts) |
| Browser Sessions | Opaque 32-byte tokens hashed via HMAC-SHA256 (`SESSION_SECRET`) before D1 storage; stored in `ge_rp_sid` cookie (`HttpOnly; SameSite=Lax; Path=/`, plus `Secure` when `https:` or `X-Forwarded-Proto: https`); 7-day expiry | [http.ts](../worker/lib/http.ts), [auth.ts](../worker/routes/auth.ts) |
| Staff Admin Auth (MFA + RBAC) | Server-side `requireStaffAccess()` on every `/api/admin/*` route verifying `staff_assignments.is_active = 1`, exact `AdminPermission`, and `sessions.mfa_verified_at`. TOTP secrets are encrypted in `user_mfa` using `AES-GCM` keyed by `SHA-256("mfa:" + SESSION_SECRET)`. Recovery codes are stored only as `SHA-256` hashes and burned atomically on use | [rbac.ts](../worker/lib/rbac.ts), [totp.ts](../worker/lib/totp.ts), [admin.ts](../worker/routes/admin.ts) |
| Staff Privilege Escalation Prevention | Only `owner` holds `staff:manage`; last remaining active Owner cannot be revoked or demoted (`409 LAST_OWNER_PROTECTED`) | [rbac.ts](../worker/lib/rbac.ts), [admin.ts](../worker/routes/admin.ts) |
| Web Shop & Checkout Integrity | Prices, totals, currency, and `total_ge_coins` are always computed server-side from active D1 `products`; client prices/statuses are ignored (`test/api.test.ts` verified). Checkout uses `(user_id, idempotency_key)` uniqueness | [orders.ts](../worker/routes/orders.ts), [validation.ts](../worker/lib/validation.ts) |
| Payment Webhooks | Payments only transition to `paid` after server cryptographic signature verification (`applyVerifiedWebhookEvent`) with `webhook_events` `provider_event_id` replay deduplication | [webhooks.ts](../worker/routes/webhooks.ts), [adapter.ts](../worker/payments/adapter.ts) |
| Order Ownership & Credential Protection | `/api/orders*` queries scope strictly to `session.user.id` (`403 FORBIDDEN` on cross-user access); `externalPlayerId` uniqueness rejects duplicates (`409 EXTERNAL_PLAYER_ID_TAKEN`); changing `email` or `externalPlayerId` requires PBKDF2 password verification (`POST /api/profile/verify-password`), a scoped HMAC token, matching re-entry, and explicit confirmation | [orders.ts](../worker/routes/orders.ts), [profile.ts](../worker/routes/profile.ts) |
| Fulfillment Queue & Game S2S API | Disabled by default (`GAME_INTEGRATION_ENABLED="false"`). Private `/api/game/*` routes are excluded from `src/` & `dist/`, authenticate via canonical HMAC-SHA256 (`SHA-256` body digest + `±300s` timestamp skew + `game_s2s_replays` nonce uniqueness), acquire atomic D1 leases (`UPDATE ... WHERE ... RETURNING`), and enforce single-grant `acknowledgment_key` idempotency | [gameAuth.ts](../worker/lib/gameAuth.ts), [gameDeliveries.ts](../worker/routes/gameDeliveries.ts), [deliveryQueue.ts](../worker/lib/deliveryQueue.ts) |
| Input & URL Safety | Strict schema/range validators; CMS announcements & product images enforce safe URL checks rejecting `javascript:` or unsafe schemes; bounded request reader caps JSON payloads at `64 KiB` (`413 PAYLOAD_TOO_LARGE`) | [http.ts](../worker/lib/http.ts), [validation.ts](../worker/lib/validation.ts), [admin.ts](../worker/routes/admin.ts) |
| Abuse & Brute-Force Rate Limiting | D1-backed atomic sliding-window counters across register (`10/300s`), login (`8/300s`), profile (`20/300s`), order creation/retry (`15/300s`), webhooks (`60/60s`), MFA verify, and S2S game endpoints (`240/60s`), returning `429` with `Retry-After` | [rateLimit.ts](../worker/lib/rateLimit.ts) |
| CORS, CSRF & Edge Headers | `OPTIONS` preflight allowlists same-origin + configured `ALLOWED_ORIGINS`; untrusted cross-origin `POST`/`PUT`/`PATCH`/`DELETE` requests return `403 CORS_ORIGIN_DENIED` (never `Access-Control-Allow-Origin: *`). Both Worker API responses and static assets ([public/\_headers](../public/_headers)) enforce `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `Strict-Transport-Security` over HTTPS | [http.ts](../worker/lib/http.ts), [public/\_headers](../public/_headers) |
| Audit Logging | All sensitive staff actions (product CRUD, order delivery changes, announcements, Dev Blog edits/reverts, staff assignments/revocations, MFA changes & failed challenges) append to `admin_audit_logs`; game delivery transitions append to `delivery_logs` | [rbac.ts](../worker/lib/rbac.ts), [deliveryQueue.ts](../worker/lib/deliveryQueue.ts) |

---

## 2. Secret Management Practices

1. **Git Hygiene:** [.gitignore](../.gitignore) excludes `.env`, `.env.*`, `.dev.vars`, and `.wrangler/`. Never commit `.dev.vars` or paste real keys into source files or client components.
2. **No Frontend Exposure:** Never name any Cloudflare secret with `VITE_` or import Worker env types in `src/`. Automated bundle checks verify `src/` and `dist/` contain zero `/api/game/*` endpoints or `GAME_SERVER_*` / `SESSION_SECRET` references.
3. **Production Secret Provisioning:** Store all secrets exclusively with Wrangler Secrets:
   ```bash
   npx wrangler secret put SESSION_SECRET
   npx wrangler secret put PAYMENT_WEBHOOK_SECRET
   npx wrangler secret put GAME_SERVER_HMAC_SECRET
   npx wrangler secret put GAME_SERVER_HMAC_SECRET_NEXT # Only while rotating S2S keys
   ```
4. **Admin Bootstrap Hygiene:** Leave `ADMIN_BOOTSTRAP_EMAILS=""` empty in [wrangler.jsonc](../wrangler.jsonc) and `.dev.vars`. Only populate it temporarily when creating the first production Owner account, then clear it immediately and assign remaining staff inside `/admin` -> **Staff**.
5. **Key Rotation Impact:**
   - **Rotating `SESSION_SECRET`:** Invalidates active browser sessions cleanly AND prevents decrypting previously enrolled `user_mfa.totp_secret_encrypted` rows (`SESSION_SECRET` derives the AES-GCM key). Schedule MFA re-enrollment or decrypt/re-encrypt `user_mfa` rows during planned maintenance if rotating `SESSION_SECRET`.
   - **Rotating `GAME_SERVER_HMAC_SECRET`:** Zero downtime via `GAME_SERVER_HMAC_SECRET_NEXT` overlapping secret slot (documented in [GAME_INTEGRATION.md](./GAME_INTEGRATION.md)).

---

## 3. Production Security Checklist (`TODO` Before Public Launch)

- [ ] Verify `SANDBOX_MODE="false"`, `LIVE_PAYMENTS_ENABLED="false"` (until payment gateway tested), `GAME_INTEGRATION_ENABLED="false"` (until Bort Studios staging verified), and `ADMIN_BOOTSTRAP_EMAILS=""` in production `wrangler.jsonc`.
- [ ] Enforce Cloudflare SSL/TLS **Full (Strict)** so `Secure` cookies and S2S TLS traffic cannot downgrade.
- [ ] Enroll TOTP MFA on every active Owner and Admin staff account via `/admin` -> **MFA** and store recovery codes offline.
- [ ] **`TODO` — Bot/Abuse Protection:** Consider enabling Cloudflare WAF rules on `/api/auth/*`, `/api/checkout`, and `/api/webhooks/*`, and optionally integrating Cloudflare Turnstile on signup/login before open high-traffic beta waves (not yet implemented).
- [ ] **`TODO` — Edge Security Rules & Custom CSP:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and HTTPS `Strict-Transport-Security` are active in Worker & [public/\_headers](../public/_headers). If stricter custom `Content-Security-Policy` headers are desired for Google Fonts / video CDN hosts, add tested CSP rules in `public/_headers` before launch.

---

## 4. Database Backups & Recovery (`TODO` Automation)

Cloudflare D1 includes Time Travel point-in-time recovery capabilities per Cloudflare plan, **and** operators should export regular logical SQL backups before deployments or migrations:

```bash
# Export full remote D1 snapshot locally (store safely outside Git!)
npx wrangler d1 export global-era-rp-db --remote --output="./backups/global-era-rp-$(date +%Y%m%d).sql"
```

- **Local Development Recovery:** `.wrangler/state/v3/d1` holds local SQLite state cleanly. Never copy local QA test databases into production.
- **`TODO`:** Establish a scheduled off-site/encrypted D1 backup retention policy (e.g., encrypted CI/CD export or Cloudflare D1 Time Travel verification drills) and test restoring a snapshot into a staging D1 database prior to accepting live payments.
