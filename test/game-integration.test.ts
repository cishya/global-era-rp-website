import { env, exports } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import worker from '../worker/index';
import { signWebhookPayload } from '../worker/lib/crypto';
import { enqueueVerifiedOrderDeliveries } from '../worker/lib/deliveryQueue';
import { signGameS2SRequest } from '../worker/lib/gameAuth';

const PRIMARY_S2S_SECRET = 'ge-test-game-s2s-primary-secret-0123456789abcdef';
const NEXT_S2S_SECRET = 'ge-test-game-s2s-rotated-next-secret-fedcba9876543210';

function extractCookieHeader(response: Response): string {
  const raw = response.headers.get('Set-Cookie');
  if (!raw) throw new Error('Expected Set-Cookie header');
  return raw.split(';')[0];
}

function buildGameEnabledEnv(overrides: Partial<Env> = {}): Env {
  return {
    ...env,
    GAME_INTEGRATION_ENABLED: 'true',
    GAME_SERVER_HMAC_SECRET: PRIMARY_S2S_SECRET,
    GAME_SERVER_HMAC_SECRET_NEXT: NEXT_S2S_SECRET,
    GAME_SERVER_KEY_ID: 'gs_key_v1',
    ...overrides,
  };
}

async function registerPlayer(
  username: string,
  email: string,
  externalPlayerId = `GERP-${crypto.randomUUID().slice(0, 6).toUpperCase()}`
) {
  const res = await exports.default.fetch('http://localhost/api/auth/register', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Test-Client-IP': '198.51.100.88',
    },
    body: JSON.stringify({
      username,
      email,
      externalPlayerId,
      password: 'StrongPassword123!',
      platform: 'Mobile / PC',
    }),
  });
  const body = (await res.json()) as Record<string, any>;
  return { res, body, cookie: res.ok ? extractCookieHeader(res) : '' };
}

async function callGameApi(
  targetEnv: Env,
  params: {
    method: 'GET' | 'POST';
    pathWithQuery: string;
    body?: unknown;
    serverId?: string;
    secret?: string;
    timestampSec?: number;
    nonce?: string;
    keyId?: string;
  }
): Promise<Response> {
  const rawBody = params.body === undefined ? '' : JSON.stringify(params.body);
  const headers = await signGameS2SRequest({
    secret: params.secret ?? PRIMARY_S2S_SECRET,
    serverId: params.serverId ?? 'gs-node-eu-01',
    method: params.method,
    pathWithQuery: params.pathWithQuery,
    rawBody,
    timestampSec: params.timestampSec,
    nonce: params.nonce,
    keyId: params.keyId ?? 'gs_key_v1',
  });

  if (rawBody) {
    headers['Content-Type'] = 'application/json';
  }

  const req = new Request(`http://localhost${params.pathWithQuery}`, {
    method: params.method,
    headers,
    body: params.method === 'POST' && rawBody ? rawBody : undefined,
  });

  return worker.fetch(req, targetEnv);
}

async function createAndSettleOrder(
  cookie: string,
  items: { productId: string; quantity: number }[],
  targetHandle = '@BuyerCitizen'
): Promise<string> {
  const createRes = await exports.default.fetch('http://localhost/api/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({
      items,
      targetHandle,
      idempotencyKey: `chk_${crypto.randomUUID()}`,
    }),
  });
  expect(createRes.status).toBe(201);
  const orderId = ((await createRes.json()) as any).order.id as string;

  const simRes = await exports.default.fetch(
    `http://localhost/api/sandbox/orders/${orderId}/simulate`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ outcome: 'succeeded' }),
    }
  );
  expect(simRes.status).toBe(200);
  expect(((await simRes.json()) as any).order.paymentStatus).toBe('paid');

  return orderId;
}

describe('Global Era RP Game Server Fulfillment Queue & S2S API', () => {
  it('keeps /api/game/* strictly disabled by default even with a valid HMAC signature', async () => {
    const rawBody = '';
    const headers = await signGameS2SRequest({
      secret: PRIMARY_S2S_SECRET,
      serverId: 'gs-node-disabled-01',
      method: 'GET',
      pathWithQuery: '/api/game/deliveries/pending',
      rawBody,
    });

    for (const [method, path] of [
      ['GET', '/api/game/health'],
      ['GET', '/api/game/deliveries/pending'],
      ['POST', '/api/game/deliveries/claim'],
      ['POST', '/api/game/deliveries/dlv_nonexistent/claim'],
      ['POST', '/api/game/deliveries/dlv_nonexistent/ack'],
      ['POST', '/api/game/deliveries/dlv_nonexistent/fail'],
    ] as const) {
      const res = await exports.default.fetch(`http://localhost${path}`, {
        method,
        headers,
      });
      expect(res.status).toBe(503);
      const data = (await res.json()) as any;
      expect(data.code).toBe('GAME_INTEGRATION_DISABLED');
    }
  });

  it('rejects invalid credentials, player cookies, tampered bodies, expired timestamps, and wire replay attempts', async () => {
    const gameEnv = buildGameEnabledEnv();

    // 1. Player session cookie / unauthenticated requests must fail cleanly (401)
    const player = await registerPlayer(
      'PlayerNoAccess',
      `noaccess_${crypto.randomUUID().slice(0, 8)}@example.com`
    );
    const cookieAttempt = await worker.fetch(
      new Request('http://localhost/api/game/deliveries/pending', {
        headers: { Cookie: player.cookie },
      }),
      gameEnv
    );
    expect(cookieAttempt.status).toBe(401);

    // 2. Wrong HMAC secret -> 401 INVALID_SIGNATURE
    const badSecretRes = await callGameApi(gameEnv, {
      method: 'GET',
      pathWithQuery: '/api/game/health',
      secret: 'wrong-attacker-secret-0123456789abcdef',
    });
    expect(badSecretRes.status).toBe(401);
    expect(((await badSecretRes.json()) as any).code).toBe('INVALID_SIGNATURE');

    // 3. Expired timestamp (> 300s skew) -> 401 EXPIRED_TIMESTAMP
    const expiredRes = await callGameApi(gameEnv, {
      method: 'GET',
      pathWithQuery: '/api/game/health',
      timestampSec: Math.floor(Date.now() / 1000) - 900,
    });
    expect(expiredRes.status).toBe(401);
    expect(((await expiredRes.json()) as any).code).toBe('EXPIRED_TIMESTAMP');

    // 4. Signed body tampered in transit -> 401 INVALID_SIGNATURE
    const signedHeaders = await signGameS2SRequest({
      secret: PRIMARY_S2S_SECRET,
      serverId: 'gs-node-tamper-01',
      method: 'POST',
      pathWithQuery: '/api/game/deliveries/claim',
      rawBody: JSON.stringify({ limit: 1 }),
    });
    const tamperedRes = await worker.fetch(
      new Request('http://localhost/api/game/deliveries/claim', {
        method: 'POST',
        headers: { ...signedHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({ limit: 25 }),
      }),
      gameEnv
    );
    expect(tamperedRes.status).toBe(401);
    expect(((await tamperedRes.json()) as any).code).toBe('INVALID_SIGNATURE');

    // 5. Captured identical signed request replayed inside skew window -> 401 REPLAY_DETECTED
    const capturedNonce = `replay_${crypto.randomUUID().replace(/-/g, '')}`;
    const capturedTs = Math.floor(Date.now() / 1000);
    const firstValid = await callGameApi(gameEnv, {
      method: 'GET',
      pathWithQuery: '/api/game/health',
      serverId: 'gs-node-replay-01',
      nonce: capturedNonce,
      timestampSec: capturedTs,
    });
    expect(firstValid.status).toBe(200);
    const healthJson = (await firstValid.json()) as any;
    expect(healthJson.keySlot).toBe('primary');

    const replayAttempt = await callGameApi(gameEnv, {
      method: 'GET',
      pathWithQuery: '/api/game/health',
      serverId: 'gs-node-replay-01',
      nonce: capturedNonce,
      timestampSec: capturedTs,
    });
    expect(replayAttempt.status).toBe(401);
    expect(((await replayAttempt.json()) as any).code).toBe('REPLAY_DETECTED');

    // 6. Rotation next secret works cleanly during overlap window
    const rotatedRes = await callGameApi(gameEnv, {
      method: 'GET',
      pathWithQuery: '/api/game/health',
      secret: NEXT_S2S_SECRET,
      keyId: 'gs_key_v2',
    });
    expect(rotatedRes.status).toBe(200);
    expect(((await rotatedRes.json()) as any).keySlot).toBe('next');
  });

  it('prevents unpaid, failed, canceled, or non-sandbox-mismatched orders from entering fulfillment', async () => {
    const gameEnv = buildGameEnabledEnv();
    const player = await registerPlayer(
      'UnpaidCheck',
      `unpaid_${crypto.randomUUID().slice(0, 8)}@example.com`
    );

    // Create pending unpaid order
    const pendingRes = await exports.default.fetch('http://localhost/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: player.cookie },
      body: JSON.stringify({
        items: [{ productId: 'ge-coins-starter', quantity: 1 }],
        targetHandle: '@UnpaidCheck',
        idempotencyKey: `unp_${crypto.randomUUID()}`,
      }),
    });
    const pendingOrderId = ((await pendingRes.json()) as any).order.id as string;

    // Even direct backend enqueue refuses unverified pending orders
    const enqueuePending = await enqueueVerifiedOrderDeliveries(env.DB, pendingOrderId);
    expect(enqueuePending.enqueuedCount).toBe(0);
    expect(enqueuePending.skippedReason).toBe('PAYMENT_NOT_VERIFIED');

    const unpaidPoll = await callGameApi(gameEnv, {
      method: 'GET',
      pathWithQuery: `/api/game/deliveries/pending?orderId=${encodeURIComponent(pendingOrderId)}`,
    });
    expect(unpaidPoll.status).toBe(200);
    expect(((await unpaidPoll.json()) as any).deliveries).toHaveLength(0);

    // Simulate failed payment -> still 0 queue items
    await exports.default.fetch(
      `http://localhost/api/sandbox/orders/${pendingOrderId}/simulate`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: player.cookie },
        body: JSON.stringify({ outcome: 'failed', failureReason: 'Declined' }),
      }
    );
    const enqueueFailed = await enqueueVerifiedOrderDeliveries(env.DB, pendingOrderId);
    expect(enqueueFailed.enqueuedCount).toBe(0);

    // Production server config (SANDBOX_MODE='false') must never receive sandbox test orders
    const player2 = await registerPlayer(
      'SandboxGuard',
      `sbguard_${crypto.randomUUID().slice(0, 8)}@example.com`
    );
    const sbOrderId = await createAndSettleOrder(
      player2.cookie,
      [{ productId: 'ge-coins-starter', quantity: 1 }],
      '@SandboxGuard'
    );

    const prodModeEnv = buildGameEnabledEnv({ SANDBOX_MODE: 'false' });
    const prodPoll = await callGameApi(prodModeEnv, {
      method: 'GET',
      pathWithQuery: `/api/game/deliveries/pending?orderId=${encodeURIComponent(sbOrderId)}`,
    });
    expect(prodPoll.status).toBe(200);
    const prodPollBody = (await prodPoll.json()) as any;
    expect(prodPollBody.deliveries).toHaveLength(0);
  });

  it('enforces atomic claims, blocks duplicate claims, supports idempotent acknowledgments, and completes order state', async () => {
    const gameEnv = buildGameEnabledEnv();
    const playerId = `GERP-PLR-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
    const buyer = await registerPlayer(
      'HappyBuyer',
      `happy_${crypto.randomUUID().slice(0, 8)}@example.com`,
      playerId
    );
    await exports.default.fetch('http://localhost/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: buyer.cookie },
      body: JSON.stringify({ externalPlatform: 'PC' }),
    });

    // Purchase 2 distinct products cleanly and verify via webhook
    const orderId = await createAndSettleOrder(
      buyer.cookie,
      [
        { productId: 'ge-coins-starter', quantity: 2 },
        { productId: 'vip-citizen-pass', quantity: 1 },
      ],
      '@HappyBuyer'
    );

    // Duplicate payment.succeeded webhook must NOT create extra delivery rows
    const dupEventBody = JSON.stringify({
      eventId: `evt_dup_check_${crypto.randomUUID()}`,
      eventType: 'payment.succeeded',
      orderId,
    });
    const tsSec = Math.floor(Date.now() / 1000);
    const sig = await signWebhookPayload(env.PAYMENT_WEBHOOK_SECRET, tsSec, dupEventBody);
    await exports.default.fetch('http://localhost/api/webhooks/payments/sandbox', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-GE-Signature': sig },
      body: dupEventBody,
    });

    // 1. Poll pending deliveries scoped to this player identifier
    const pollRes = await callGameApi(gameEnv, {
      method: 'GET',
      pathWithQuery: `/api/game/deliveries/pending?playerIdentifier=${encodeURIComponent(playerId)}`,
    });
    expect(pollRes.status).toBe(200);
    const pollBody = (await pollRes.json()) as any;
    expect(pollBody.deliveries).toHaveLength(2);
    expect(pollBody.deliveries[0].orderId).toBe(orderId);
    expect(pollBody.deliveries[0].playerIdentifier).toBe(playerId);
    expect(pollBody.deliveries[0].playerLinkStatus).toBe('linked');

    const item1 = pollBody.deliveries.find((d: any) => d.productId === 'ge-coins-starter');
    const item2 = pollBody.deliveries.find((d: any) => d.productId === 'vip-citizen-pass');
    expect(item1.quantity).toBe(2);
    expect(item1.geCoinsTotal).toBe(1000);
    expect(item1.deliveryStatus).toBe('pending');
    expect(item2.quantity).toBe(1);

    // 2. Server Node A claims item 1 atomically
    const claim1Res = await callGameApi(gameEnv, {
      method: 'POST',
      pathWithQuery: `/api/game/deliveries/${item1.deliveryId}/claim`,
      serverId: 'gs-node-eu-01',
      body: { leaseSeconds: 120 },
    });
    expect(claim1Res.status).toBe(200);
    const claim1Body = (await claim1Res.json()) as any;
    expect(claim1Body.claimed).toBe(true);
    expect(claim1Body.claimToken).toBeTruthy();

    // 3. Duplicate claim by Server Node B while lease active MUST return 409 ALREADY_CLAIMED
    const dupClaimRes = await callGameApi(gameEnv, {
      method: 'POST',
      pathWithQuery: `/api/game/deliveries/${item1.deliveryId}/claim`,
      serverId: 'gs-node-na-02',
      body: { leaseSeconds: 120 },
    });
    expect(dupClaimRes.status).toBe(409);
    expect(((await dupClaimRes.json()) as any).code).toBe('ALREADY_CLAIMED');

    // 4. Ack with mismatched claimToken fails (409 CLAIM_TOKEN_MISMATCH)
    const badAck = await callGameApi(gameEnv, {
      method: 'POST',
      pathWithQuery: `/api/game/deliveries/${item1.deliveryId}/ack`,
      serverId: 'gs-node-na-02',
      body: {
        claimToken: 'clm_forged_token_value',
        acknowledgmentKey: `ack_${orderId}_item1_bad`,
      },
    });
    expect(badAck.status).toBe(409);
    expect(((await badAck.json()) as any).code).toBe('CLAIM_TOKEN_MISMATCH');

    // 5. Valid ack succeeds & sets item 1 to delivered
    const ackKey1 = `ack_${orderId}_${item1.deliveryId}_tx1`;
    const ack1Res = await callGameApi(gameEnv, {
      method: 'POST',
      pathWithQuery: `/api/game/deliveries/${item1.deliveryId}/ack`,
      serverId: 'gs-node-eu-01',
      body: {
        claimToken: claim1Body.claimToken,
        acknowledgmentKey: ackKey1,
        gameTxId: 'ledger-eu-000912',
      },
    });
    expect(ack1Res.status).toBe(200);
    const ack1Body = (await ack1Res.json()) as any;
    expect(ack1Body.acknowledged).toBe(true);
    expect(ack1Body.idempotent).toBe(false);
    expect(ack1Body.delivery.deliveryStatus).toBe('delivered');
    expect(ack1Body.delivery.gameTxId).toBe('ledger-eu-000912');

    // 6. Freshly signed idempotent retry with identical acknowledgmentKey returns 200 idempotent:true
    const idempotentAckRes = await callGameApi(gameEnv, {
      method: 'POST',
      pathWithQuery: `/api/game/deliveries/${item1.deliveryId}/ack`,
      serverId: 'gs-node-eu-01',
      body: {
        claimToken: claim1Body.claimToken,
        acknowledgmentKey: ackKey1,
        gameTxId: 'ledger-eu-000912',
      },
    });
    expect(idempotentAckRes.status).toBe(200);
    const idempotentBody = (await idempotentAckRes.json()) as any;
    expect(idempotentBody.idempotent).toBe(true);
    expect(idempotentBody.alreadyDelivered).toBe(true);

    // 7. Ack attempt with a DIFFERENT acknowledgmentKey after delivery MUST be rejected (409)
    const doubleAckRes = await callGameApi(gameEnv, {
      method: 'POST',
      pathWithQuery: `/api/game/deliveries/${item1.deliveryId}/ack`,
      serverId: 'gs-node-eu-01',
      body: {
        claimToken: claim1Body.claimToken,
        acknowledgmentKey: `ack_${orderId}_different_key`,
      },
    });
    expect(doubleAckRes.status).toBe(409);
    expect(((await doubleAckRes.json()) as any).code).toBe('ALREADY_DELIVERED');

    // 8. Re-claiming or failing an already delivered item MUST return 409 ALREADY_DELIVERED
    const claimDelivered = await callGameApi(gameEnv, {
      method: 'POST',
      pathWithQuery: `/api/game/deliveries/${item1.deliveryId}/claim`,
      serverId: 'gs-node-eu-01',
    });
    expect(claimDelivered.status).toBe(409);

    const failDelivered = await callGameApi(gameEnv, {
      method: 'POST',
      pathWithQuery: `/api/game/deliveries/${item1.deliveryId}/fail`,
      serverId: 'gs-node-eu-01',
      body: {
        claimToken: claim1Body.claimToken,
        reason: 'temporary_outage',
        errorMessage: 'Too late outage test',
      },
    });
    expect(failDelivered.status).toBe(409);
    expect(((await failDelivered.json()) as any).code).toBe('ALREADY_DELIVERED');

    // 9. Claim & ack item 2 via batch endpoint -> parent order becomes 'delivered' automatically
    const batchClaim = await callGameApi(gameEnv, {
      method: 'POST',
      pathWithQuery: '/api/game/deliveries/claim',
      serverId: 'gs-node-eu-01',
      body: {
        deliveryIds: [item1.deliveryId, item2.deliveryId],
        leaseSeconds: 90,
      },
    });
    expect(batchClaim.status).toBe(200);
    const batchBody = (await batchClaim.json()) as any;
    expect(batchBody.claimed).toHaveLength(1);
    expect(batchBody.claimed[0].delivery.deliveryId).toBe(item2.deliveryId);
    expect(batchBody.skipped).toHaveLength(1);
    expect(batchBody.skipped[0].code).toBe('ALREADY_DELIVERED');

    const ack2Res = await callGameApi(gameEnv, {
      method: 'POST',
      pathWithQuery: `/api/game/deliveries/${item2.deliveryId}/ack`,
      serverId: 'gs-node-eu-01',
      body: {
        claimToken: batchBody.claimed[0].claimToken,
        acknowledgmentKey: `ack_${orderId}_${item2.deliveryId}_tx2`,
        gameTxId: 'ledger-eu-000913',
      },
    });
    expect(ack2Res.status).toBe(200);

    // Buyer sees parent order marked delivered via /api/orders/:id
    const buyerOrderRes = await exports.default.fetch(`http://localhost/api/orders/${orderId}`, {
      headers: { Cookie: buyer.cookie },
    });
    expect(buyerOrderRes.status).toBe(200);
    const buyerOrderBody = (await buyerOrderRes.json()) as any;
    expect(buyerOrderBody.order.deliveryStatus).toBe('delivered');
    expect(buyerOrderBody.order.deliveredAt).toBeTruthy();
  });

  it('handles offline player defers, failed deliveries with backoff, failure logs, lease expiration, and holds cleanly', async () => {
    const gameEnv = buildGameEnabledEnv();
    const player = await registerPlayer(
      'OfflineCitizen',
      `offline_${crypto.randomUUID().slice(0, 8)}@example.com`
    );

    // Simulate legacy unlinked account row before creating order
    await env.DB.prepare(
      `UPDATE player_profiles SET external_player_id = NULL, linked_at = NULL WHERE user_id = ?1`
    )
      .bind(player.body.user.id)
      .run();

    // Order created while profile is unlinked
    const orderId = await createAndSettleOrder(
      player.cookie,
      [{ productId: 'ge-coins-starter', quantity: 1 }],
      '@OfflineCitizen'
    );

    const pollInitial = await callGameApi(gameEnv, {
      method: 'GET',
      pathWithQuery: `/api/game/deliveries/pending?orderId=${encodeURIComponent(orderId)}`,
    });
    const d0 = ((await pollInitial.json()) as any).deliveries[0];
    expect(d0.playerIdentifier).toBeNull();
    expect(d0.playerLinkStatus).toBe('unlinked');

    // Claim & report player_not_linked defer -> refunds attempt_count to 0
    const claimUnlinked = await callGameApi(gameEnv, {
      method: 'POST',
      pathWithQuery: `/api/game/deliveries/${d0.deliveryId}/claim`,
      serverId: 'gs-node-01',
    });
    const token0 = ((await claimUnlinked.json()) as any).claimToken;

    const deferRes = await callGameApi(gameEnv, {
      method: 'POST',
      pathWithQuery: `/api/game/deliveries/${d0.deliveryId}/fail`,
      serverId: 'gs-node-01',
      body: {
        claimToken: token0,
        reason: 'player_not_linked',
        errorMessage: 'Player has not linked an external in-game ID yet.',
        retryAfterSeconds: 300,
      },
    });
    expect(deferRes.status).toBe(200);
    const deferBody = (await deferRes.json()) as any;
    expect(deferBody.delivery.deliveryStatus).toBe('deferred');
    expect(deferBody.delivery.attemptCount).toBe(0);

    // When citizen updates their external player ID via verified multi-step flow, deferred item promotes immediately to pending!
    const lateExtId = `GERP-LATE-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
    const verifyRes = await exports.default.fetch('http://localhost/api/profile/verify-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: player.cookie },
      body: JSON.stringify({ currentPassword: 'StrongPassword123!', target: 'playerId' }),
    });
    expect(verifyRes.status).toBe(200);
    const verifyToken = ((await verifyRes.json()) as any).verificationToken as string;

    const linkRes = await exports.default.fetch('http://localhost/api/profile/player-id', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: player.cookie },
      body: JSON.stringify({
        verificationToken: verifyToken,
        newExternalPlayerId: lateExtId,
        confirmExternalPlayerId: lateExtId,
        confirmed: true,
      }),
    });
    expect(linkRes.status).toBe(200);

    // Re-claim now shows linked playerIdentifier
    const claimOfflineTest = await callGameApi(gameEnv, {
      method: 'POST',
      pathWithQuery: `/api/game/deliveries/${d0.deliveryId}/claim`,
      serverId: 'gs-node-01',
    });
    expect(claimOfflineTest.status).toBe(200);
    const offlineClaimBody = (await claimOfflineTest.json()) as any;
    expect(offlineClaimBody.delivery.playerIdentifier).toBe(lateExtId);

    // Simulate player currently offline -> defer cleanly without burning retry budget
    const offlineFailRes = await callGameApi(gameEnv, {
      method: 'POST',
      pathWithQuery: `/api/game/deliveries/${d0.deliveryId}/fail`,
      serverId: 'gs-node-01',
      body: {
        claimToken: offlineClaimBody.claimToken,
        reason: 'player_offline',
        errorMessage: 'Player character is offline across active shards.',
        retryAfterSeconds: 180,
      },
    });
    expect(offlineFailRes.status).toBe(200);
    expect(((await offlineFailRes.json()) as any).delivery.attemptCount).toBe(0);

    // While retry cooldown active, immediate claim returns 409 RETRY_COOLDOWN_ACTIVE
    const duringCooldown = await callGameApi(gameEnv, {
      method: 'POST',
      pathWithQuery: `/api/game/deliveries/${d0.deliveryId}/claim`,
      serverId: 'gs-node-01',
    });
    expect(duringCooldown.status).toBe(409);
    expect(((await duringCooldown.json()) as any).code).toBe('RETRY_COOLDOWN_ACTIVE');

    // Fast-forward cooldown -> claim again -> simulate temporary server outage failure
    await env.DB.prepare(
      `UPDATE delivery_queue SET next_retry_at = '2020-01-01T00:00:00.000Z' WHERE id = ?1`
    )
      .bind(d0.deliveryId)
      .run();

    const claimOutageTest = await callGameApi(gameEnv, {
      method: 'POST',
      pathWithQuery: `/api/game/deliveries/${d0.deliveryId}/claim`,
      serverId: 'gs-node-01',
    });
    expect(claimOutageTest.status).toBe(200);
    const tokenOutage = ((await claimOutageTest.json()) as any).claimToken;

    const failOutageRes = await callGameApi(gameEnv, {
      method: 'POST',
      pathWithQuery: `/api/game/deliveries/${d0.deliveryId}/fail`,
      serverId: 'gs-node-01',
      body: {
        claimToken: tokenOutage,
        reason: 'temporary_outage',
        errorCode: 'GAME_DB_TIMEOUT',
        errorMessage: 'Game inventory cluster timed out while applying grant.',
        retryAfterSeconds: 120,
      },
    });
    expect(failOutageRes.status).toBe(200);
    const failOutageBody = (await failOutageRes.json()) as any;
    expect(failOutageBody.delivery.deliveryStatus).toBe('failed');
    expect(failOutageBody.delivery.attemptCount).toBe(1);
    expect(failOutageBody.delivery.lastErrorCode).toBe('GAME_DB_TIMEOUT');

    // Fast-forward retry backoff -> claim by Node 01 -> simulate crash (lease expiry) -> Node 02 reclaims & succeeds!
    await env.DB.prepare(
      `UPDATE delivery_queue SET next_retry_at = '2020-01-01T00:00:00.000Z' WHERE id = ?1`
    )
      .bind(d0.deliveryId)
      .run();

    const crashedClaim = await callGameApi(gameEnv, {
      method: 'POST',
      pathWithQuery: `/api/game/deliveries/${d0.deliveryId}/claim`,
      serverId: 'gs-node-01',
      body: { leaseSeconds: 30 },
    });
    expect(crashedClaim.status).toBe(200);

    // Expire Node 01's lease cleanly
    await env.DB.prepare(
      `UPDATE delivery_queue SET lease_expires_at = '2020-01-01T00:00:00.000Z' WHERE id = ?1`
    )
      .bind(d0.deliveryId)
      .run();

    const recoveryClaim = await callGameApi(gameEnv, {
      method: 'POST',
      pathWithQuery: `/api/game/deliveries/${d0.deliveryId}/claim`,
      serverId: 'gs-node-02-recovery',
    });
    expect(recoveryClaim.status).toBe(200);
    const recoveryBody = (await recoveryClaim.json()) as any;
    expect(recoveryBody.delivery.attemptCount).toBe(3);

    const recoveryAck = await callGameApi(gameEnv, {
      method: 'POST',
      pathWithQuery: `/api/game/deliveries/${d0.deliveryId}/ack`,
      serverId: 'gs-node-02-recovery',
      body: {
        claimToken: recoveryBody.claimToken,
        acknowledgmentKey: `ack_recovery_${d0.deliveryId}`,
        gameTxId: 'ledger-recovery-55',
      },
    });
    expect(recoveryAck.status).toBe(200);
    expect(((await recoveryAck.json()) as any).delivery.deliveryStatus).toBe('delivered');

    // Verify failure & defer & recovery events were all logged cleanly in delivery_logs
    const logsRes = await env.DB.prepare(
      `SELECT event_type, error_code FROM delivery_logs WHERE delivery_id = ?1 ORDER BY created_at ASC`
    )
      .bind(d0.deliveryId)
      .all<{ event_type: string; error_code: string | null }>();
    const events = (logsRes.results ?? []).map((r) => r.event_type);
    expect(events).toContain('enqueued');
    expect(events).toContain('deferred');
    expect(events).toContain('failed');
    expect(events).toContain('delivered');
    expect((logsRes.results ?? []).some((r) => r.error_code === 'GAME_DB_TIMEOUT')).toBe(true);

    // Permanent rejection puts delivery + parent order on admin 'hold' cleanly
    const holdOrderId = await createAndSettleOrder(
      player.cookie,
      [{ productId: 'digital-founder-crest', quantity: 1 }],
      '@OfflineCitizen'
    );
    const holdPoll = await callGameApi(gameEnv, {
      method: 'GET',
      pathWithQuery: `/api/game/deliveries/pending?orderId=${encodeURIComponent(holdOrderId)}`,
    });
    const holdItemId = ((await holdPoll.json()) as any).deliveries[0].deliveryId as string;
    const holdClaim = await callGameApi(gameEnv, {
      method: 'POST',
      pathWithQuery: `/api/game/deliveries/${holdItemId}/claim`,
      serverId: 'gs-node-01',
    });
    const holdClaimToken = ((await holdClaim.json()) as any).claimToken;

    const holdFail = await callGameApi(gameEnv, {
      method: 'POST',
      pathWithQuery: `/api/game/deliveries/${holdItemId}/fail`,
      serverId: 'gs-node-01',
      body: {
        claimToken: holdClaimToken,
        reason: 'permanent_rejection',
        errorCode: 'ACCOUNT_BANNED_IN_GAME',
        errorMessage: 'Target game character permanently banned; requires support review.',
      },
    });
    expect(holdFail.status).toBe(200);
    const holdFailBody = (await holdFail.json()) as any;
    expect(holdFailBody.retryScheduled).toBe(false);
    expect(holdFailBody.delivery.deliveryStatus).toBe('hold');

    const heldPollAfter = await callGameApi(gameEnv, {
      method: 'GET',
      pathWithQuery: `/api/game/deliveries/pending?orderId=${encodeURIComponent(holdOrderId)}`,
    });
    expect(((await heldPollAfter.json()) as any).deliveries).toHaveLength(0);
  });
});
