import { sha256Hex, signWebhookPayload } from '../lib/crypto';
import { enqueueVerifiedOrderDeliveries } from '../lib/deliveryQueue';
import { errorResponse, jsonResponse, readBoundedText, readJsonBody } from '../lib/http';
import { enforceRateLimit } from '../lib/rateLimit';
import {
  resolvePaymentAdapter,
  resolvePaymentRuntime,
  type VerifiedWebhookEvent,
} from '../payments/adapter';
import type { OrderItemRow, OrderRow, PaymentAttemptRow } from '../types';
import { requireAuth } from './auth';
import { serializeOrder } from './orders';

export async function applyVerifiedWebhookEvent(
  db: D1Database,
  event: VerifiedWebhookEvent,
  rawBody: string
): Promise<{
  duplicate: boolean;
  ignoredReason?: string;
  order?: OrderRow;
}> {
  const payloadHash = await sha256Hex(rawBody);
  const nowIso = new Date().toISOString();

  // Atomic webhook replay guard via PRIMARY KEY (provider_event_id)
  const insertEventResult = await db
    .prepare(
      `INSERT OR IGNORE INTO webhook_events (
        provider_event_id, provider, event_type, order_id, payload_sha256, received_at
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6)`
    )
    .bind(
      event.providerEventId,
      event.provider,
      event.eventType,
      event.orderId,
      payloadHash,
      nowIso
    )
    .run();

  if ((insertEventResult.meta?.changes ?? 0) === 0) {
    return { duplicate: true };
  }

  const order = await db
    .prepare(`SELECT * FROM orders WHERE id = ?1 LIMIT 1`)
    .bind(event.orderId)
    .first<OrderRow>();

  if (!order) {
    return { duplicate: false, ignoredReason: 'order_not_found' };
  }

  // Never downgrade an already settled/paid order cleanly
  if (order.payment_status === 'paid' || order.payment_status === 'refunded') {
    return { duplicate: false, ignoredReason: 'already_paid', order };
  }

  if (event.eventType === 'payment.succeeded') {
    await db.batch([
      db
        .prepare(
          `UPDATE orders
           SET status = 'paid',
               payment_status = 'paid',
               payment_provider = ?1,
               provider_checkout_id = COALESCE(?2, provider_checkout_id),
               failure_reason = NULL,
               canceled_at = NULL,
               paid_at = ?3,
               updated_at = ?3
           WHERE id = ?4 AND payment_status NOT IN ('paid', 'refunded')`
        )
        .bind(event.provider, event.providerCheckoutId ?? null, nowIso, order.id),
      db
        .prepare(
          `UPDATE payment_attempts
           SET status = 'succeeded',
               error_message = NULL,
               updated_at = ?1
           WHERE id = (
             SELECT id FROM payment_attempts
             WHERE order_id = ?2
             ORDER BY attempt_number DESC
             LIMIT 1
           )`
        )
        .bind(nowIso, order.id),
    ]);
    await enqueueVerifiedOrderDeliveries(db, order.id);
  } else if (event.eventType === 'payment.failed') {
    const reason = event.failureReason || 'Payment authorization declined in gateway.';
    await db.batch([
      db
        .prepare(
          `UPDATE orders
           SET status = 'failed',
               payment_status = 'failed',
               payment_provider = ?1,
               failure_reason = ?2,
               updated_at = ?3
           WHERE id = ?4 AND payment_status NOT IN ('paid', 'refunded')`
        )
        .bind(event.provider, reason, nowIso, order.id),
      db
        .prepare(
          `UPDATE payment_attempts
           SET status = 'failed',
               error_message = ?1,
               updated_at = ?2
           WHERE id = (
             SELECT id FROM payment_attempts
             WHERE order_id = ?3
             ORDER BY attempt_number DESC
             LIMIT 1
           )`
        )
        .bind(reason, nowIso, order.id),
    ]);
  } else if (event.eventType === 'payment.canceled') {
    await db.batch([
      db
        .prepare(
          `UPDATE orders
           SET status = 'canceled',
               payment_status = 'canceled',
               payment_provider = ?1,
               canceled_at = ?2,
               updated_at = ?2
           WHERE id = ?3 AND payment_status NOT IN ('paid', 'refunded')`
        )
        .bind(event.provider, nowIso, order.id),
      db
        .prepare(
          `UPDATE payment_attempts
           SET status = 'canceled',
               updated_at = ?1
           WHERE id = (
             SELECT id FROM payment_attempts
             WHERE order_id = ?2
             ORDER BY attempt_number DESC
             LIMIT 1
           )`
        )
        .bind(nowIso, order.id),
    ]);
  }

  const updatedOrder = await db
    .prepare(`SELECT * FROM orders WHERE id = ?1 LIMIT 1`)
    .bind(order.id)
    .first<OrderRow>();

  return { duplicate: false, order: updatedOrder ?? order };
}

export async function handlePaymentWebhook(
  request: Request,
  env: Env,
  providerId: string
): Promise<Response> {
  const rate = await enforceRateLimit(
    env.DB,
    request,
    { scope: 'webhooks:payment', limit: 60, windowSeconds: 60 },
    providerId
  );
  if (!rate.allowed) return rate.response;

  const bounded = await readBoundedText(request);
  if (!bounded.ok) return bounded.response;

  const adapter = resolvePaymentAdapter(env, providerId);
  const verifiedEvent = await adapter.verifyWebhook(request, bounded.text, env);

  if (!verifiedEvent) {
    return errorResponse(
      401,
      'INVALID_WEBHOOK_SIGNATURE',
      'Webhook signature verification failed or provider is not configured.'
    );
  }

  const result = await applyVerifiedWebhookEvent(env.DB, verifiedEvent, bounded.text);

  return jsonResponse({
    received: true,
    duplicate: result.duplicate,
    ignoredReason: result.ignoredReason ?? null,
    orderId: verifiedEvent.orderId,
    paymentStatus: result.order?.payment_status ?? null,
  });
}

export async function handleSandboxSimulate(
  request: Request,
  env: Env,
  orderId: string
): Promise<Response> {
  if (env.SANDBOX_MODE !== 'true' || env.LIVE_PAYMENTS_ENABLED === 'true') {
    return errorResponse(
      403,
      'SANDBOX_DISABLED',
      'Sandbox webhook simulation is disabled in this environment.'
    );
  }

  const secret = env.PAYMENT_WEBHOOK_SECRET?.trim();
  if (!secret) {
    return errorResponse(
      503,
      'SANDBOX_SECRET_MISSING',
      'PAYMENT_WEBHOOK_SECRET is not configured for local sandbox verification.'
    );
  }

  const auth = await requireAuth(request, env);
  if (!auth.ok) return auth.response;

  const order = await env.DB.prepare(`SELECT * FROM orders WHERE id = ?1 LIMIT 1`)
    .bind(orderId)
    .first<OrderRow>();
  if (!order) return errorResponse(404, 'ORDER_NOT_FOUND', 'Order not found.');
  if (order.user_id !== auth.session.user.id) {
    return errorResponse(403, 'FORBIDDEN', 'You do not own this order.');
  }

  const parsed = await readJsonBody<{
    outcome?: unknown;
    failureReason?: unknown;
    eventId?: unknown;
  }>(request);
  if (!parsed.ok) return parsed.response;

  const outcome = parsed.data.outcome;
  if (outcome !== 'succeeded' && outcome !== 'failed' && outcome !== 'canceled') {
    return errorResponse(
      400,
      'INVALID_OUTCOME',
      "Outcome must be 'succeeded', 'failed', or 'canceled'."
    );
  }

  const eventType =
    outcome === 'succeeded'
      ? 'payment.succeeded'
      : outcome === 'failed'
      ? 'payment.failed'
      : 'payment.canceled';

  const eventId =
    typeof parsed.data.eventId === 'string' && parsed.data.eventId.trim().length >= 4
      ? parsed.data.eventId.trim()
      : `evt_sb_${crypto.randomUUID()}`;

  const rawBody = JSON.stringify({
    eventId,
    eventType,
    orderId: order.id,
    providerCheckoutId: order.provider_checkout_id,
    failureReason:
      typeof parsed.data.failureReason === 'string'
        ? parsed.data.failureReason.trim().slice(0, 200)
        : undefined,
  });

  const tsSec = Math.floor(Date.now() / 1000);
  const sigHeader = await signWebhookPayload(secret, tsSec, rawBody);
  const syntheticReq = new Request(
    `${new URL(request.url).origin}/api/webhooks/payments/sandbox`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-GE-Signature': sigHeader,
      },
      body: rawBody,
    }
  );

  const adapter = resolvePaymentAdapter(env, 'sandbox');
  const verified = await adapter.verifyWebhook(syntheticReq, rawBody, env);
  if (!verified) {
    return errorResponse(500, 'SANDBOX_VERIFY_FAILED', 'Internal sandbox signature failure.');
  }

  const result = await applyVerifiedWebhookEvent(env.DB, verified, rawBody);

  const [itemsRes, attemptsRes] = await Promise.all([
    env.DB.prepare(`SELECT * FROM order_items WHERE order_id = ?1`)
      .bind(order.id)
      .all<OrderItemRow>(),
    env.DB.prepare(
      `SELECT * FROM payment_attempts WHERE order_id = ?1 ORDER BY attempt_number DESC`
    )
      .bind(order.id)
      .all<PaymentAttemptRow>(),
  ]);

  return jsonResponse({
    simulated: true,
    duplicate: result.duplicate,
    order: serializeOrder(
      result.order ?? order,
      itemsRes.results ?? [],
      attemptsRes.results ?? []
    ),
    paymentRuntime: resolvePaymentRuntime(env),
  });
}
