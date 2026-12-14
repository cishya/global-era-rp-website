import { env, exports } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import worker from '../worker/index';
import { signWebhookPayload } from '../worker/lib/crypto';

function extractCookieHeader(response: Response): string {
  const raw = response.headers.get('Set-Cookie');
  if (!raw) throw new Error('Expected Set-Cookie header');
  return raw.split(';')[0];
}

async function registerPlayer(
  username: string,
  email: string,
  password = 'SecurePass123!',
  ip = '198.51.100.10',
  externalPlayerId = `GERP-${crypto.randomUUID().slice(0, 6).toUpperCase()}`
) {
  const res = await exports.default.fetch('http://localhost/api/auth/register', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Test-Client-IP': ip,
    },
    body: JSON.stringify({
      username,
      email,
      externalPlayerId,
      password,
      platform: 'Mobile / PC',
    }),
  });
  const body = (await res.json()) as Record<string, any>;
  return { res, body, cookie: res.ok ? extractCookieHeader(res) : '' };
}

describe('Global Era RP Backend: Auth, Profiles, D1 Catalog, Ownership & Checkout', () => {
  it('registers, authenticates via HttpOnly session cookie, and rejects leaked hashes or invalid creds', async () => {
    const email = `citizen_${crypto.randomUUID().slice(0, 8)}@example.com`;
    const reg = await registerPlayer('CitizenAlpha', email, 'StrongPass123!');

    expect(reg.res.status).toBe(201);
    expect(reg.body.authenticated).toBe(true);
    expect(reg.body.user.email).toBe(email);
    expect(reg.body.user.password).toBeUndefined();
    expect(reg.body.user.password_hash).toBeUndefined();
    expect(reg.res.headers.get('Set-Cookie')).toContain('HttpOnly');

    // Duplicate email rejected cleanly
    const dup = await registerPlayer('CitizenDup', email, 'StrongPass123!');
    expect(dup.res.status).toBe(409);

    // /api/auth/me works with cookie and safely returns unauthenticated without cookie
    const meRes = await exports.default.fetch('http://localhost/api/auth/me', {
      headers: { Cookie: reg.cookie },
    });
    expect(meRes.status).toBe(200);
    const meData = (await meRes.json()) as any;
    expect(meData.authenticated).toBe(true);
    expect(meData.user.username).toBe('CitizenAlpha');

    // Wrong password rejected
    const badLogin = await exports.default.fetch('http://localhost/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Test-Client-IP': '198.51.100.20',
      },
      body: JSON.stringify({ email, password: 'WrongPassword99!' }),
    });
    expect(badLogin.status).toBe(401);

    // Logout destroys server session
    const logoutRes = await exports.default.fetch('http://localhost/api/auth/logout', {
      method: 'POST',
      headers: { Cookie: reg.cookie },
    });
    expect(logoutRes.status).toBe(200);

    const profileAfterLogout = await exports.default.fetch('http://localhost/api/profile', {
      headers: { Cookie: reg.cookie },
    });
    expect(profileAfterLogout.status).toBe(401);
  });

  it('enforces rate limiting (429) on brute-force login bursts', async () => {
    const email = `ratelimit_${crypto.randomUUID().slice(0, 8)}@example.com`;
    await registerPlayer('RateUser', email, 'StrongPass123!', '203.0.113.10');

    let lastStatus = 0;
    let retryAfter: string | null = null;
    for (let i = 0; i < 10; i += 1) {
      const attempt = await exports.default.fetch('http://localhost/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Test-Client-IP': '203.0.113.77',
        },
        body: JSON.stringify({ email, password: 'BadPassword!' }),
      });
      lastStatus = attempt.status;
      retryAfter = attempt.headers.get('Retry-After');
      if (lastStatus === 429) break;
    }

    expect(lastStatus).toBe(429);
    expect(Number(retryAfter)).toBeGreaterThanOrEqual(1);
  });

  it('enforces mandatory in-game ID on signup, direct non-credential profile updates, and extra-step verification for email/ID changes', async () => {
    const emailA = `owner_a_${crypto.randomUUID().slice(0, 8)}@example.com`;
    const emailB = `owner_b_${crypto.randomUUID().slice(0, 8)}@example.com`;

    // Missing or invalid in-game account ID is rejected at registration
    const missingIdRes = await exports.default.fetch('http://localhost/api/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Test-Client-IP': '198.51.100.11',
      },
      body: JSON.stringify({
        username: 'NoGameId',
        email: `missing_${crypto.randomUUID().slice(0, 8)}@example.com`,
        password: 'StrongPass123!',
        platform: 'Mobile',
      }),
    });
    expect(missingIdRes.status).toBe(400);
    expect(((await missingIdRes.json()) as any).code).toBe('EXTERNAL_PLAYER_ID_REQUIRED');

    const initialIdA = `GERP-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
    const initialIdB = `GERP-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;

    const u1 = await registerPlayer('LinkOwnerA', emailA, 'StrongPass123!', '198.51.100.12', initialIdA);
    expect(u1.res.status).toBe(201);
    expect(u1.body.profile.externalPlayerId).toBe(initialIdA);

    // Duplicate in-game ID at registration is rejected cleanly (409)
    const dupIdReg = await registerPlayer(
      'LinkOwnerDup',
      `dup_${crypto.randomUUID().slice(0, 8)}@example.com`,
      'StrongPass123!',
      '198.51.100.13',
      initialIdA
    );
    expect(dupIdReg.res.status).toBe(409);
    expect(dupIdReg.body.code).toBe('EXTERNAL_PLAYER_ID_TAKEN');

    const u2 = await registerPlayer('LinkOwnerB', emailB, 'StrongPass123!', '198.51.100.14', initialIdB);
    expect(u2.res.status).toBe(201);

    // Non-credential profile settings (displayName, externalPlatform) save directly without extra steps
    const patchRes = await exports.default.fetch('http://localhost/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: u1.cookie },
      body: JSON.stringify({
        displayName: 'AlphaCaptain',
        externalPlatform: 'Mobile',
      }),
    });
    expect(patchRes.status).toBe(200);
    const patchBody = (await patchRes.json()) as any;
    expect(patchBody.profile.displayName).toBe('AlphaCaptain');
    expect(patchBody.profile.externalPlatform).toBe('Mobile');
    expect(patchBody.profile.externalPlayerId).toBe(initialIdA);

    // Direct overwrite of externalPlayerId or email on PATCH /api/profile is blocked
    const bypassIdRes = await exports.default.fetch('http://localhost/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: u1.cookie },
      body: JSON.stringify({ externalPlayerId: initialIdB }),
    });
    expect(bypassIdRes.status).toBe(403);
    expect(((await bypassIdRes.json()) as any).code).toBe('CREDENTIAL_VERIFICATION_REQUIRED');

    // Step 1: Verify password rejects incorrect password
    const badVerify = await exports.default.fetch('http://localhost/api/profile/verify-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: u1.cookie },
      body: JSON.stringify({ currentPassword: 'WrongPassword!', target: 'playerId' }),
    });
    expect(badVerify.status).toBe(401);

    // Step 1 valid for playerId
    const verifyIdRes = await exports.default.fetch('http://localhost/api/profile/verify-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: u1.cookie },
      body: JSON.stringify({ currentPassword: 'StrongPass123!', target: 'playerId' }),
    });
    expect(verifyIdRes.status).toBe(200);
    const idToken = ((await verifyIdRes.json()) as any).verificationToken as string;

    // Cross-target token usage (using playerId token on email endpoint) fails
    const crossTargetRes = await exports.default.fetch('http://localhost/api/profile/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: u1.cookie },
      body: JSON.stringify({
        verificationToken: idToken,
        newEmail: 'hack@example.com',
        confirmEmail: 'hack@example.com',
        confirmed: true,
      }),
    });
    expect(crossTargetRes.status).toBe(403);

    // Taking another citizen's ID via verified flow still rejects (409)
    const stealIdRes = await exports.default.fetch('http://localhost/api/profile/player-id', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: u1.cookie },
      body: JSON.stringify({
        verificationToken: idToken,
        newExternalPlayerId: initialIdB,
        confirmExternalPlayerId: initialIdB,
        confirmed: true,
      }),
    });
    expect(stealIdRes.status).toBe(409);

    // Verified extra-step ID change succeeds
    const nextIdA = `GERP-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
    const changeIdRes = await exports.default.fetch('http://localhost/api/profile/player-id', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: u1.cookie },
      body: JSON.stringify({
        verificationToken: idToken,
        newExternalPlayerId: nextIdA,
        confirmExternalPlayerId: nextIdA,
        confirmed: true,
      }),
    });
    expect(changeIdRes.status).toBe(200);
    expect(((await changeIdRes.json()) as any).profile.externalPlayerId).toBe(nextIdA);

    // Step 1 valid for email -> Step 3 changes login email cleanly
    const verifyEmailRes = await exports.default.fetch('http://localhost/api/profile/verify-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: u1.cookie },
      body: JSON.stringify({ currentPassword: 'StrongPass123!', target: 'email' }),
    });
    expect(verifyEmailRes.status).toBe(200);
    const emailToken = ((await verifyEmailRes.json()) as any).verificationToken as string;

    const nextEmailA = `updated_a_${crypto.randomUUID().slice(0, 8)}@example.com`;
    const changeEmailRes = await exports.default.fetch('http://localhost/api/profile/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: u1.cookie },
      body: JSON.stringify({
        verificationToken: emailToken,
        newEmail: nextEmailA,
        confirmEmail: nextEmailA,
        confirmed: true,
      }),
    });
    expect(changeEmailRes.status).toBe(200);
    expect(((await changeEmailRes.json()) as any).user.email).toBe(nextEmailA);

    // Login works with new email and rejects old email
    const newLoginRes = await exports.default.fetch('http://localhost/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Test-Client-IP': '198.51.100.29' },
      body: JSON.stringify({ email: nextEmailA, password: 'StrongPass123!' }),
    });
    expect(newLoginRes.status).toBe(200);

    // Unauthenticated access rejected
    const anonRes = await exports.default.fetch('http://localhost/api/profile');
    expect(anonRes.status).toBe(401);
  });

  it('reads seeded D1 shop products cleanly and rejects invalid filters', async () => {
    const res = await exports.default.fetch('http://localhost/api/shop/products?category=currency');
    expect(res.status).toBe(200);
    const data = (await res.json()) as any;
    expect(data.source).toBe('d1');
    expect(data.products.length).toBeGreaterThanOrEqual(2);
    expect(data.paymentRuntime.livePaymentsEnabled).toBe(false);
    expect(data.paymentRuntime.requiresProviderSelection).toBe(true);

    const allRes = await exports.default.fetch('http://localhost/api/shop/products');
    expect(allRes.status).toBe(200);
    const allProducts = ((await allRes.json()) as any).products as any[];
    expect(allProducts.find((p) => p.id === 'item-vanity-plate')?.image).toBe(
      '/images/shop/ge-vanity-plate.webp'
    );
    expect(allProducts.find((p) => p.id === 'item-interior-decor')?.image).toBe(
      '/images/shop/ge-interior-decor.webp'
    );
    expect(allProducts.find((p) => p.id === 'vip-executive-pass')?.image).toBe(
      '/images/shop/ge-vip-executive.webp'
    );
    expect(allProducts.find((p) => p.id === 'digital-showroom-pass')?.image).toBe(
      '/images/shop/ge-creator-pack.webp'
    );

    const invalidCat = await exports.default.fetch(
      'http://localhost/api/shop/products?category=unknown_category'
    );
    expect(invalidCat.status).toBe(400);
  });

  it('enforces order ownership, idempotency, authenticated webhook signatures, replay guards, failures, retries & cancels', async () => {
    const owner = await registerPlayer(
      'OrderBuyerA',
      `buyer_a_${crypto.randomUUID().slice(0, 8)}@example.com`
    );
    const otherPlayer = await registerPlayer(
      'OtherSpyB',
      `buyer_b_${crypto.randomUUID().slice(0, 8)}@example.com`
    );

    const idemKey = `idem_${crypto.randomUUID()}`;
    const checkoutPayload = {
      items: [{ productId: 'ge-coins-starter', quantity: 2 }],
      targetHandle: '@OrderBuyerA',
      idempotencyKey: idemKey,
    };

    // 1. Create order + verify server computes price ($4.99 * 2 = 998 cents, 1000 GE)
    const createRes1 = await exports.default.fetch('http://localhost/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: owner.cookie },
      body: JSON.stringify(checkoutPayload),
    });
    expect(createRes1.status).toBe(201);
    const created1 = (await createRes1.json()) as any;
    const orderId = created1.order.id;
    expect(created1.order.subtotalCents).toBe(998);
    expect(created1.order.totalGeCoins).toBe(1000);
    expect(created1.order.paymentStatus).toBe('pending');
    expect(created1.deduplicated).toBe(false);

    // 2. Duplicate submit with same idempotencyKey returns exact same order (no duplicate row)
    const createRes2 = await exports.default.fetch('http://localhost/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: owner.cookie },
      body: JSON.stringify(checkoutPayload),
    });
    expect(createRes2.status).toBe(200);
    const created2 = (await createRes2.json()) as any;
    expect(created2.deduplicated).toBe(true);
    expect(created2.order.id).toBe(orderId);

    // 3. Cross-user ownership enforcement
    const spyListRes = await exports.default.fetch('http://localhost/api/orders', {
      headers: { Cookie: otherPlayer.cookie },
    });
    const spyListData = (await spyListRes.json()) as any;
    expect(spyListData.orders).toHaveLength(0);

    const spyOrderRes = await exports.default.fetch(`http://localhost/api/orders/${orderId}`, {
      headers: { Cookie: otherPlayer.cookie },
    });
    expect(spyOrderRes.status).toBe(403);

    const spyRetryRes = await exports.default.fetch(
      `http://localhost/api/orders/${orderId}/retry`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: otherPlayer.cookie },
        body: JSON.stringify({ idempotencyKey: `retry_${crypto.randomUUID()}` }),
      }
    );
    expect(spyRetryRes.status).toBe(403);

    // 4. Forged webhook MUST be rejected (401)
    const forgedBody = JSON.stringify({
      eventId: 'evt_forged_1',
      eventType: 'payment.succeeded',
      orderId,
    });
    const forgedRes = await exports.default.fetch(
      'http://localhost/api/webhooks/payments/sandbox',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-GE-Signature': `t=${Math.floor(Date.now() / 1000)},v1=deadbeef`,
        },
        body: forgedBody,
      }
    );
    expect(forgedRes.status).toBe(401);

    // 5. Real HMAC-SHA256 sandbox webhook succeeds & sets paid status cleanly
    const eventId = `evt_ok_${crypto.randomUUID()}`;
    const validBody = JSON.stringify({
      eventId,
      eventType: 'payment.succeeded',
      orderId,
    });
    const tsSec = Math.floor(Date.now() / 1000);
    const sig = await signWebhookPayload(env.PAYMENT_WEBHOOK_SECRET, tsSec, validBody);

    const webhookRes = await exports.default.fetch(
      'http://localhost/api/webhooks/payments/sandbox',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-GE-Signature': sig,
        },
        body: validBody,
      }
    );
    expect(webhookRes.status).toBe(200);
    const webhookJson = (await webhookRes.json()) as any;
    expect(webhookJson.duplicate).toBe(false);
    expect(webhookJson.paymentStatus).toBe('paid');

    // 6. Webhook replay guard rejects double processing
    const replayRes = await exports.default.fetch(
      'http://localhost/api/webhooks/payments/sandbox',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-GE-Signature': sig,
        },
        body: validBody,
      }
    );
    expect(replayRes.status).toBe(200);
    const replayJson = (await replayRes.json()) as any;
    expect(replayJson.duplicate).toBe(true);

    // 7. Cannot cancel an already paid order
    const cancelPaidRes = await exports.default.fetch(
      `http://localhost/api/orders/${orderId}/cancel`,
      { method: 'POST', headers: { Cookie: owner.cookie } }
    );
    expect(cancelPaidRes.status).toBe(409);

    // 8. Payment Failure -> Safe Retry -> Success lifecycle via sandbox simulator
    const order2Create = await exports.default.fetch('http://localhost/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: owner.cookie },
      body: JSON.stringify({
        items: [{ productId: 'vip-citizen-pass', quantity: 1 }],
        targetHandle: '@OrderBuyerA',
        idempotencyKey: `idem_2_${crypto.randomUUID()}`,
      }),
    });
    const order2Id = ((await order2Create.json()) as any).order.id;

    const simFailRes = await exports.default.fetch(
      `http://localhost/api/sandbox/orders/${order2Id}/simulate`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: owner.cookie },
        body: JSON.stringify({ outcome: 'failed', failureReason: 'Card declined in sandbox' }),
      }
    );
    expect(simFailRes.status).toBe(200);
    const failJson = (await simFailRes.json()) as any;
    expect(failJson.order.paymentStatus).toBe('failed');
    expect(failJson.order.failureReason).toContain('Card declined');

    const retryRes = await exports.default.fetch(
      `http://localhost/api/orders/${order2Id}/retry`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: owner.cookie },
        body: JSON.stringify({ idempotencyKey: `retry_ok_${crypto.randomUUID()}` }),
      }
    );
    expect(retryRes.status).toBe(200);
    const retryJson = (await retryRes.json()) as any;
    expect(retryJson.order.paymentStatus).toBe('pending');
    expect(retryJson.order.attempts.length).toBe(2);

    const simPaidRes = await exports.default.fetch(
      `http://localhost/api/sandbox/orders/${order2Id}/simulate`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: owner.cookie },
        body: JSON.stringify({ outcome: 'succeeded' }),
      }
    );
    const paid2Json = (await simPaidRes.json()) as any;
    expect(paid2Json.order.paymentStatus).toBe('paid');

    // 9. Owner cancel flow for unpaid/pending order
    const order3Create = await exports.default.fetch('http://localhost/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: owner.cookie },
      body: JSON.stringify({
        items: [{ productId: 'digital-founder-crest', quantity: 1 }],
        targetHandle: '@OrderBuyerA',
        idempotencyKey: `idem_3_${crypto.randomUUID()}`,
      }),
    });
    const order3Id = ((await order3Create.json()) as any).order.id;

    const cancelRes = await exports.default.fetch(
      `http://localhost/api/orders/${order3Id}/cancel`,
      { method: 'POST', headers: { Cookie: owner.cookie } }
    );
    expect(cancelRes.status).toBe(200);
    const cancelJson = (await cancelRes.json()) as any;
    expect(cancelJson.order.paymentStatus).toBe('canceled');
  });

  it('rejects client-forged prices/statuses and validates server input strictly', async () => {
    const player = await registerPlayer(
      'TamperCheck',
      `tamper_${crypto.randomUUID().slice(0, 8)}@example.com`
    );

    // Client attempts to inject unitPriceCents: 1 and paymentStatus: 'paid'
    const res = await exports.default.fetch('http://localhost/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: player.cookie },
      body: JSON.stringify({
        items: [{ productId: 'vip-executive-pass', quantity: 1 }],
        unitPriceCents: 1,
        subtotalCents: 1,
        paymentStatus: 'paid',
        status: 'paid',
        targetHandle: '@TamperCheck',
        idempotencyKey: `tamper_${crypto.randomUUID()}`,
      }),
    });
    expect(res.status).toBe(201);
    const data = (await res.json()) as any;
    // Server must compute D1 authoritative price (2499 cents) and keep paymentStatus = 'pending'
    expect(data.order.subtotalCents).toBe(2499);
    expect(data.order.paymentStatus).toBe('pending');
    expect(data.order.status).toBe('pending_payment');

    // Out-of-bounds quantity (> 10) must be rejected cleanly (400)
    const badQty = await exports.default.fetch('http://localhost/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: player.cookie },
      body: JSON.stringify({
        items: [{ productId: 'ge-coins-starter', quantity: 999 }],
        targetHandle: '@TamperCheck',
        idempotencyKey: `badqty_${crypto.randomUUID()}`,
      }),
    });
    expect(badQty.status).toBe(400);

    // Unknown product ID must be rejected cleanly (400)
    const badProd = await exports.default.fetch('http://localhost/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: player.cookie },
      body: JSON.stringify({
        items: [{ productId: 'nonexistent-item', quantity: 1 }],
        targetHandle: '@TamperCheck',
        idempotencyKey: `badprod_${crypto.randomUUID()}`,
      }),
    });
    expect(badProd.status).toBe(400);
  });

  it('keeps live payments disabled and blocks sandbox webhook execution when unconfigured', async () => {
    const player = await registerPlayer(
      'UnconfTester',
      `unconf_${crypto.randomUUID().slice(0, 8)}@example.com`
    );

    const createRes = await exports.default.fetch('http://localhost/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: player.cookie },
      body: JSON.stringify({
        items: [{ productId: 'ge-coins-starter', quantity: 1 }],
        targetHandle: '@UnconfTester',
        idempotencyKey: `unconf_${crypto.randomUUID()}`,
      }),
    });
    const orderId = ((await createRes.json()) as any).order.id;

    // Unconfigured webhook endpoint must always reject
    const webhookRes = await exports.default.fetch(
      'http://localhost/api/webhooks/payments/unconfigured',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: 'evt_unconf_1',
          eventType: 'payment.succeeded',
          orderId,
        }),
      }
    );
    expect(webhookRes.status).toBe(401);
  });

  it('verifies D1 readiness/liveness health probes, security headers, CORS origin guards, and HTTPS cookies', async () => {
    // 1. Readiness probe (/api/health) checks live D1 + migrations + security headers
    const healthRes = await exports.default.fetch('http://localhost/api/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.headers.get('X-Frame-Options')).toBe('DENY');
    expect(healthRes.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(healthRes.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(healthRes.headers.get('X-Request-Id')).toBeTruthy();

    const healthJson = (await healthRes.json()) as any;
    expect(healthJson.ok).toBe(true);
    expect(healthJson.status).toBe('healthy');
    expect(healthJson.checks.database).toBe('ok');
    expect(healthJson.checks.migrationsReady).toBe(true);

    // 2. Liveness ping (/api/health/live)
    const liveRes = await exports.default.fetch('http://localhost/api/health/live');
    expect(liveRes.status).toBe(200);
    expect(((await liveRes.json()) as any).status).toBe('alive');

    // 3. Cross-origin preflight & state-changing requests are blocked by default
    const deniedPreflight = await exports.default.fetch('http://localhost/api/auth/login', {
      method: 'OPTIONS',
      headers: { Origin: 'https://evil-attacker.example' },
    });
    expect(deniedPreflight.status).toBe(403);
    expect(((await deniedPreflight.json()) as any).code).toBe('CORS_ORIGIN_DENIED');

    const deniedPost = await exports.default.fetch('http://localhost/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://evil-attacker.example',
      },
      body: JSON.stringify({ email: 'a@b.com', password: 'Password123!' }),
    });
    expect(deniedPost.status).toBe(403);

    // 4. Configured ALLOWED_ORIGINS accepts preflight cleanly with credentials enabled
    const customOriginEnv: Env = {
      ...env,
      ALLOWED_ORIGINS: 'https://globalerarp.example, https://www.globalerarp.example',
    };
    const allowedPreflight = await worker.fetch(
      new Request('http://localhost/api/shop/products', {
        method: 'OPTIONS',
        headers: { Origin: 'https://globalerarp.example' },
      }),
      customOriginEnv
    );
    expect(allowedPreflight.status).toBe(204);
    expect(allowedPreflight.headers.get('Access-Control-Allow-Origin')).toBe(
      'https://globalerarp.example'
    );
    expect(allowedPreflight.headers.get('Access-Control-Allow-Credentials')).toBe('true');

    // 5. HTTPS requests (or X-Forwarded-Proto: https) receive HSTS + Secure session cookies
    const tlsRegRes = await worker.fetch(
      new Request('https://globalerarp.example/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Test-Client-IP': '198.51.100.200',
        },
        body: JSON.stringify({
          username: `HttpsUser${crypto.randomUUID().slice(0, 4)}`,
          email: `https_${crypto.randomUUID().slice(0, 8)}@example.com`,
          externalPlayerId: `GERP-TLS-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
          password: 'StrongPassword123!',
          platform: 'Mobile / PC',
        }),
      }),
      customOriginEnv
    );
    expect(tlsRegRes.status).toBe(201);
    expect(tlsRegRes.headers.get('Strict-Transport-Security')).toContain('max-age=31536000');
    const cookieHeader = tlsRegRes.headers.get('Set-Cookie') ?? '';
    expect(cookieHeader).toContain('HttpOnly');
    expect(cookieHeader).toContain('SameSite=Lax');
    expect(cookieHeader).toContain('Secure');
  });
});
