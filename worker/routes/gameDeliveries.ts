import { timingSafeEqualStrings } from '../lib/crypto';
import {
  recordDeliveryLog,
  serializeGameDelivery,
  syncOrderAggregateDeliveryStatus,
  type SerializedGameDelivery,
} from '../lib/deliveryQueue';
import { requireGameServerAuth } from '../lib/gameAuth';
import { errorResponse, jsonResponse, readBoundedText } from '../lib/http';
import type { DeliveryFailReason, DeliveryQueueRow } from '../types';

const DEFAULT_LEASE_SECONDS = 120;
const MIN_LEASE_SECONDS = 30;
const MAX_LEASE_SECONDS = 600;
const ALLOWED_FAIL_REASONS = new Set<DeliveryFailReason>([
  'player_offline',
  'player_not_linked',
  'temporary_outage',
  'engine_error',
  'permanent_rejection',
]);

function allowsSandboxFulfillment(env: Env): boolean {
  return env.SANDBOX_MODE === 'true' && env.LIVE_PAYMENTS_ENABLED !== 'true';
}

function clampLeaseSeconds(raw: unknown): number {
  const num = Number(raw);
  if (!Number.isFinite(num) || !Number.isInteger(num)) {
    return DEFAULT_LEASE_SECONDS;
  }
  return Math.max(MIN_LEASE_SECONDS, Math.min(MAX_LEASE_SECONDS, num));
}

function parseJsonString<T>(raw: string): { ok: true; data: T } | { ok: false; response: Response } {
  if (!raw.trim()) {
    return {
      ok: false,
      response: errorResponse(400, 'EMPTY_BODY', 'Request JSON body is required.'),
    };
  }
  try {
    return { ok: true, data: JSON.parse(raw) as T };
  } catch {
    return {
      ok: false,
      response: errorResponse(400, 'INVALID_JSON', 'Malformed JSON body.'),
    };
  }
}

export async function handleGameHealth(request: Request, env: Env): Promise<Response> {
  const bounded = await readBoundedText(request);
  if (!bounded.ok) return bounded.response;

  const authCheck = await requireGameServerAuth(request, env, bounded.text, 'game:health');
  if (!authCheck.ok) return authCheck.response;

  const allowSandbox = allowsSandboxFulfillment(env) ? 1 : 0;
  const countsRes = await env.DB.prepare(
    `SELECT delivery_status, COUNT(*) AS count
     FROM delivery_queue
     WHERE (?1 = 1 OR is_sandbox = 0)
     GROUP BY delivery_status`
  )
    .bind(allowSandbox)
    .all<{ delivery_status: string; count: number }>();

  const queueSummary: Record<string, number> = {
    pending: 0,
    claimed: 0,
    deferred: 0,
    failed: 0,
    delivered: 0,
    hold: 0,
    canceled: 0,
  };
  for (const row of countsRes.results ?? []) {
    queueSummary[row.delivery_status] = row.count;
  }

  return jsonResponse({
    ok: true,
    integrationEnabled: true,
    serverId: authCheck.auth.serverId,
    keySlot: authCheck.auth.matchedSecretSlot,
    allowSandboxFulfillment: allowSandbox === 1,
    queueSummary,
    serverTime: new Date().toISOString(),
  });
}

export async function handleGameListPendingDeliveries(
  request: Request,
  env: Env
): Promise<Response> {
  const bounded = await readBoundedText(request);
  if (!bounded.ok) return bounded.response;

  const authCheck = await requireGameServerAuth(request, env, bounded.text, 'game:poll');
  if (!authCheck.ok) return authCheck.response;

  const url = new URL(request.url);
  const rawLimit = Number(url.searchParams.get('limit') ?? '25');
  const limit = Number.isInteger(rawLimit) ? Math.max(1, Math.min(100, rawLimit)) : 25;
  const playerIdentifier = url.searchParams.get('playerIdentifier')?.trim() || null;
  const orderId = url.searchParams.get('orderId')?.trim() || null;

  const allowSandbox = allowsSandboxFulfillment(env) ? 1 : 0;
  const nowIso = new Date().toISOString();

  const filters: string[] = [
    `o.status = 'paid'`,
    `o.payment_status = 'paid'`,
    `(?1 = 1 OR dq.is_sandbox = 0)`,
    `(
      dq.delivery_status = 'pending'
      OR (dq.delivery_status IN ('deferred', 'failed')
          AND dq.attempt_count < dq.max_attempts
          AND (dq.next_retry_at IS NULL OR dq.next_retry_at <= ?2))
      OR (dq.delivery_status = 'claimed'
          AND dq.lease_expires_at IS NOT NULL
          AND dq.lease_expires_at <= ?2
          AND dq.attempt_count < dq.max_attempts)
    )`,
  ];
  const binds: (string | number)[] = [allowSandbox, nowIso];

  if (playerIdentifier) {
    binds.push(playerIdentifier);
    filters.push(
      `COALESCE(pp.external_player_id, dq.player_identifier, o.external_player_id_snapshot) = ?${binds.length}`
    );
  }
  if (orderId) {
    binds.push(orderId);
    filters.push(`dq.order_id = ?${binds.length}`);
  }

  binds.push(limit);
  const sql = `
    SELECT dq.*,
           pp.external_player_id AS live_external_player_id,
           o.paid_at AS order_paid_at
    FROM delivery_queue dq
    INNER JOIN orders o ON o.id = dq.order_id
    LEFT JOIN player_profiles pp ON pp.user_id = dq.user_id
    WHERE ${filters.join(' AND ')}
    ORDER BY dq.created_at ASC
    LIMIT ?${binds.length}
  `;

  const res = await env.DB.prepare(sql)
    .bind(...binds)
    .all<DeliveryQueueRow & { live_external_player_id: string | null; order_paid_at: string | null }>();

  const deliveries = (res.results ?? []).map((row) => ({
    ...serializeGameDelivery(row, {
      liveLinkedPlayerId: row.live_external_player_id,
      paidAt: row.order_paid_at,
    }),
    claimableReason:
      row.delivery_status === 'claimed'
        ? 'lease_expired'
        : row.delivery_status === 'deferred'
        ? 'defer_cooldown_elapsed'
        : row.delivery_status === 'failed'
        ? 'retry_cooldown_elapsed'
        : 'ready',
  }));

  return jsonResponse({
    deliveries,
    count: deliveries.length,
    allowSandboxFulfillment: allowSandbox === 1,
    serverTime: nowIso,
  });
}

async function claimSingleDeliveryRow(
  db: D1Database,
  params: {
    deliveryId: string;
    serverId: string;
    leaseSeconds: number;
    allowSandbox: number;
  }
): Promise<
  | {
      ok: true;
      claimToken: string;
      leaseExpiresAt: string;
      delivery: SerializedGameDelivery;
    }
  | {
      ok: false;
      status: number;
      code: string;
      message: string;
      deliveryId: string;
      currentStatus?: string;
    }
> {
  const claimToken = `clm_${crypto.randomUUID().replace(/-/g, '')}`;
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const leaseExpiresAt = new Date(nowMs + params.leaseSeconds * 1000).toISOString();

  const updated = await db
    .prepare(
      `UPDATE delivery_queue
       SET delivery_status = 'claimed',
           claimed_by_server = ?1,
           claim_token = ?2,
           claimed_at = ?3,
           lease_expires_at = ?4,
           next_retry_at = NULL,
           attempt_count = attempt_count + 1,
           updated_at = ?3
       WHERE id = ?5
         AND attempt_count < max_attempts
         AND EXISTS (
           SELECT 1 FROM orders o
           WHERE o.id = delivery_queue.order_id
             AND o.status = 'paid'
             AND o.payment_status = 'paid'
             AND o.delivery_status NOT IN ('delivered', 'canceled', 'hold')
             AND (?6 = 1 OR delivery_queue.is_sandbox = 0)
         )
         AND (
           delivery_status = 'pending'
           OR (delivery_status IN ('deferred', 'failed')
               AND (next_retry_at IS NULL OR next_retry_at <= ?3))
           OR (delivery_status = 'claimed'
               AND lease_expires_at IS NOT NULL
               AND lease_expires_at <= ?3)
         )
       RETURNING *`
    )
    .bind(
      params.serverId,
      claimToken,
      nowIso,
      leaseExpiresAt,
      params.deliveryId,
      params.allowSandbox
    )
    .first<DeliveryQueueRow>();

  if (updated) {
    await recordDeliveryLog(db, {
      deliveryId: updated.id,
      orderId: updated.order_id,
      eventType: 'claimed',
      serverId: params.serverId,
      attemptNumber: updated.attempt_count,
      claimToken,
      details: { leaseExpiresAt, leaseSeconds: params.leaseSeconds },
    });

    await syncOrderAggregateDeliveryStatus(db, updated.order_id);

    const extra = await db
      .prepare(
        `SELECT pp.external_player_id AS live_player_id, o.paid_at AS order_paid_at
         FROM orders o
         LEFT JOIN player_profiles pp ON pp.user_id = o.user_id
         WHERE o.id = ?1 LIMIT 1`
      )
      .bind(updated.order_id)
      .first<{ live_player_id: string | null; order_paid_at: string | null }>();

    return {
      ok: true,
      claimToken,
      leaseExpiresAt,
      delivery: serializeGameDelivery(updated, {
        liveLinkedPlayerId: extra?.live_player_id ?? null,
        paidAt: extra?.order_paid_at ?? null,
      }),
    };
  }

  // Inspect why conditional claim did not match so caller gets precise diagnostics
  const existing = await db
    .prepare(
      `SELECT dq.*, o.status AS order_status, o.payment_status, o.delivery_status AS order_delivery_status
       FROM delivery_queue dq
       LEFT JOIN orders o ON o.id = dq.order_id
       WHERE dq.id = ?1 LIMIT 1`
    )
    .bind(params.deliveryId)
    .first<
      DeliveryQueueRow & {
        order_status: string | null;
        payment_status: string | null;
        order_delivery_status: string | null;
      }
    >();

  if (!existing) {
    return {
      ok: false,
      status: 404,
      code: 'DELIVERY_NOT_FOUND',
      message: `Delivery item '${params.deliveryId}' does not exist.`,
      deliveryId: params.deliveryId,
    };
  }

  if (existing.order_status !== 'paid' || existing.payment_status !== 'paid') {
    return {
      ok: false,
      status: 409,
      code: 'PAYMENT_NOT_VERIFIED',
      message: 'Only server-verified paid orders can be claimed for fulfillment.',
      deliveryId: params.deliveryId,
      currentStatus: existing.delivery_status,
    };
  }

  if (existing.is_sandbox === 1 && params.allowSandbox === 0) {
    return {
      ok: false,
      status: 403,
      code: 'SANDBOX_DELIVERY_DISABLED',
      message: 'Sandbox fulfillment entries cannot be claimed while SANDBOX_MODE is false.',
      deliveryId: params.deliveryId,
      currentStatus: existing.delivery_status,
    };
  }

  if (existing.delivery_status === 'delivered' || existing.order_delivery_status === 'delivered') {
    return {
      ok: false,
      status: 409,
      code: 'ALREADY_DELIVERED',
      message: 'This purchase item has already been delivered.',
      deliveryId: params.deliveryId,
      currentStatus: existing.delivery_status,
    };
  }

  if (existing.delivery_status === 'claimed') {
    return {
      ok: false,
      status: 409,
      code: 'ALREADY_CLAIMED',
      message: `Delivery item is already claimed by '${existing.claimed_by_server ?? 'another node'}' until ${existing.lease_expires_at}.`,
      deliveryId: params.deliveryId,
      currentStatus: existing.delivery_status,
    };
  }

  if (existing.attempt_count >= existing.max_attempts) {
    return {
      ok: false,
      status: 409,
      code: 'MAX_ATTEMPTS_EXCEEDED',
      message: 'Delivery reached maximum automatic retry attempts; requires staff review.',
      deliveryId: params.deliveryId,
      currentStatus: existing.delivery_status,
    };
  }

  if (
    existing.delivery_status === 'hold' ||
    existing.delivery_status === 'canceled' ||
    existing.order_delivery_status === 'hold' ||
    existing.order_delivery_status === 'canceled'
  ) {
    return {
      ok: false,
      status: 409,
      code: 'DELIVERY_NOT_ELIGIBLE',
      message: 'Delivery is currently on hold or canceled.',
      deliveryId: params.deliveryId,
      currentStatus: existing.delivery_status,
    };
  }

  return {
    ok: false,
    status: 409,
    code: 'RETRY_COOLDOWN_ACTIVE',
    message: `Delivery retry cooldown active until ${existing.next_retry_at}.`,
    deliveryId: params.deliveryId,
    currentStatus: existing.delivery_status,
  };
}

export async function handleGameClaimSingleDelivery(
  request: Request,
  env: Env,
  deliveryId: string
): Promise<Response> {
  const bounded = await readBoundedText(request);
  if (!bounded.ok) return bounded.response;

  const authCheck = await requireGameServerAuth(request, env, bounded.text, 'game:claim');
  if (!authCheck.ok) return authCheck.response;

  let leaseSeconds = DEFAULT_LEASE_SECONDS;
  if (bounded.text.trim()) {
    const parsed = parseJsonString<{ leaseSeconds?: unknown }>(bounded.text);
    if (!parsed.ok) return parsed.response;
    leaseSeconds = clampLeaseSeconds(parsed.data.leaseSeconds);
  }

  const allowSandbox = allowsSandboxFulfillment(env) ? 1 : 0;
  const result = await claimSingleDeliveryRow(env.DB, {
    deliveryId,
    serverId: authCheck.auth.serverId,
    leaseSeconds,
    allowSandbox,
  });

  if (!result.ok) {
    return errorResponse(result.status, result.code, result.message);
  }

  return jsonResponse({
    claimed: true,
    claimToken: result.claimToken,
    leaseExpiresAt: result.leaseExpiresAt,
    delivery: result.delivery,
  });
}

export async function handleGameClaimBatchDeliveries(
  request: Request,
  env: Env
): Promise<Response> {
  const bounded = await readBoundedText(request);
  if (!bounded.ok) return bounded.response;

  const authCheck = await requireGameServerAuth(request, env, bounded.text, 'game:claim');
  if (!authCheck.ok) return authCheck.response;

  let body: {
    deliveryIds?: unknown;
    playerIdentifier?: unknown;
    limit?: unknown;
    leaseSeconds?: unknown;
  } = {};

  if (bounded.text.trim()) {
    const parsed = parseJsonString<typeof body>(bounded.text);
    if (!parsed.ok) return parsed.response;
    body = parsed.data;
  }

  const leaseSeconds = clampLeaseSeconds(body.leaseSeconds);
  const allowSandbox = allowsSandboxFulfillment(env) ? 1 : 0;

  let targetIds: string[] = [];
  if (Array.isArray(body.deliveryIds)) {
    const cleanIds = body.deliveryIds
      .filter((x): x is string => typeof x === 'string' && /^[A-Za-z0-9_-]{4,80}$/.test(x.trim()))
      .map((x) => x.trim());
    if (cleanIds.length === 0 || cleanIds.length > 25) {
      return errorResponse(
        400,
        'INVALID_DELIVERY_IDS',
        'deliveryIds must contain 1 to 25 valid delivery IDs.'
      );
    }
    targetIds = Array.from(new Set(cleanIds));
  } else {
    const limit = Number.isInteger(Number(body.limit))
      ? Math.max(1, Math.min(25, Number(body.limit)))
      : 10;
    const playerFilter =
      typeof body.playerIdentifier === 'string' && body.playerIdentifier.trim()
        ? body.playerIdentifier.trim()
        : null;
    const nowIso = new Date().toISOString();

    const candidatesRes = playerFilter
      ? await env.DB.prepare(
          `SELECT dq.id
           FROM delivery_queue dq
           INNER JOIN orders o ON o.id = dq.order_id
           LEFT JOIN player_profiles pp ON pp.user_id = dq.user_id
           WHERE o.status = 'paid' AND o.payment_status = 'paid'
             AND o.delivery_status NOT IN ('delivered', 'canceled', 'hold')
             AND (?1 = 1 OR dq.is_sandbox = 0)
             AND COALESCE(pp.external_player_id, dq.player_identifier, o.external_player_id_snapshot) = ?2
             AND (
               dq.delivery_status = 'pending'
               OR (dq.delivery_status IN ('deferred', 'failed')
                   AND dq.attempt_count < dq.max_attempts
                   AND (dq.next_retry_at IS NULL OR dq.next_retry_at <= ?3))
               OR (dq.delivery_status = 'claimed'
                   AND dq.lease_expires_at IS NOT NULL
                   AND dq.lease_expires_at <= ?3
                   AND dq.attempt_count < dq.max_attempts)
             )
           ORDER BY dq.created_at ASC
           LIMIT ?4`
        )
          .bind(allowSandbox, playerFilter, nowIso, limit)
          .all<{ id: string }>()
      : await env.DB.prepare(
          `SELECT dq.id
           FROM delivery_queue dq
           INNER JOIN orders o ON o.id = dq.order_id
           WHERE o.status = 'paid' AND o.payment_status = 'paid'
             AND o.delivery_status NOT IN ('delivered', 'canceled', 'hold')
             AND (?1 = 1 OR dq.is_sandbox = 0)
             AND (
               dq.delivery_status = 'pending'
               OR (dq.delivery_status IN ('deferred', 'failed')
                   AND dq.attempt_count < dq.max_attempts
                   AND (dq.next_retry_at IS NULL OR dq.next_retry_at <= ?2))
               OR (dq.delivery_status = 'claimed'
                   AND dq.lease_expires_at IS NOT NULL
                   AND dq.lease_expires_at <= ?2
                   AND dq.attempt_count < dq.max_attempts)
             )
           ORDER BY dq.created_at ASC
           LIMIT ?3`
        )
          .bind(allowSandbox, nowIso, limit)
          .all<{ id: string }>();

    targetIds = (candidatesRes.results ?? []).map((r) => r.id);
  }

  const claimed: {
    claimToken: string;
    leaseExpiresAt: string;
    delivery: SerializedGameDelivery;
  }[] = [];
  const skipped: { deliveryId: string; code: string; message: string; currentStatus?: string }[] =
    [];

  for (const id of targetIds) {
    const res = await claimSingleDeliveryRow(env.DB, {
      deliveryId: id,
      serverId: authCheck.auth.serverId,
      leaseSeconds,
      allowSandbox,
    });
    if (res.ok) {
      claimed.push({
        claimToken: res.claimToken,
        leaseExpiresAt: res.leaseExpiresAt,
        delivery: res.delivery,
      });
    } else {
      skipped.push({
        deliveryId: id,
        code: res.code,
        message: res.message,
        currentStatus: res.currentStatus,
      });
    }
  }

  return jsonResponse({
    claimed,
    skipped,
    leaseSeconds,
    serverTime: new Date().toISOString(),
  });
}

export async function handleGameAckDelivery(
  request: Request,
  env: Env,
  deliveryId: string
): Promise<Response> {
  const bounded = await readBoundedText(request);
  if (!bounded.ok) return bounded.response;

  const authCheck = await requireGameServerAuth(request, env, bounded.text, 'game:ack');
  if (!authCheck.ok) return authCheck.response;

  const parsed = parseJsonString<{
    claimToken?: unknown;
    acknowledgmentKey?: unknown;
    gameTxId?: unknown;
    deliveredNote?: unknown;
  }>(bounded.text);
  if (!parsed.ok) return parsed.response;

  const claimToken =
    typeof parsed.data.claimToken === 'string' ? parsed.data.claimToken.trim() : '';
  const acknowledgmentKey =
    typeof parsed.data.acknowledgmentKey === 'string' ? parsed.data.acknowledgmentKey.trim() : '';

  if (acknowledgmentKey.length < 8 || acknowledgmentKey.length > 128) {
    return errorResponse(
      400,
      'INVALID_ACK_KEY',
      'acknowledgmentKey must be 8-128 characters for idempotent delivery verification.'
    );
  }

  const gameTxId =
    typeof parsed.data.gameTxId === 'string' && parsed.data.gameTxId.trim()
      ? parsed.data.gameTxId.trim().slice(0, 128)
      : null;
  const deliveredNote =
    typeof parsed.data.deliveredNote === 'string' && parsed.data.deliveredNote.trim()
      ? parsed.data.deliveredNote.trim().slice(0, 240)
      : null;

  const existing = await env.DB.prepare(
    `SELECT dq.*, o.status AS order_status, o.payment_status, o.delivery_status AS order_delivery_status,
            o.paid_at AS order_paid_at, pp.external_player_id AS live_player_id
     FROM delivery_queue dq
     LEFT JOIN orders o ON o.id = dq.order_id
     LEFT JOIN player_profiles pp ON pp.user_id = dq.user_id
     WHERE dq.id = ?1 LIMIT 1`
  )
    .bind(deliveryId)
    .first<
      DeliveryQueueRow & {
        order_status: string | null;
        payment_status: string | null;
        order_delivery_status: string | null;
        order_paid_at: string | null;
        live_player_id: string | null;
      }
    >();

  if (!existing) {
    return errorResponse(404, 'DELIVERY_NOT_FOUND', 'Delivery item not found.');
  }

  // Idempotent delivery acknowledgment handling (Req 6)
  if (existing.delivery_status === 'delivered') {
    if (
      existing.acknowledgment_key &&
      (await timingSafeEqualStrings(existing.acknowledgment_key, acknowledgmentKey))
    ) {
      return jsonResponse({
        acknowledged: true,
        idempotent: true,
        alreadyDelivered: true,
        delivery: serializeGameDelivery(existing, {
          liveLinkedPlayerId: existing.live_player_id,
          paidAt: existing.order_paid_at,
        }),
      });
    }

    return errorResponse(
      409,
      'ALREADY_DELIVERED',
      'Purchase item was already delivered under a different acknowledgmentKey; duplicate reward blocked.'
    );
  }

  if (
    existing.order_status !== 'paid' ||
    existing.payment_status !== 'paid' ||
    existing.order_delivery_status === 'canceled' ||
    existing.order_delivery_status === 'hold'
  ) {
    return errorResponse(
      409,
      'ORDER_NOT_ELIGIBLE',
      'Associated order is not eligible for delivery (unpaid, refunded, canceled, or held).'
    );
  }

  if (
    existing.delivery_status !== 'claimed' ||
    !existing.claim_token ||
    !claimToken ||
    !(await timingSafeEqualStrings(existing.claim_token, claimToken))
  ) {
    return errorResponse(
      409,
      'CLAIM_TOKEN_MISMATCH',
      'Missing or stale claimToken. Claim the delivery item cleanly before acknowledging.'
    );
  }

  const keyConflict = await env.DB.prepare(
    `SELECT id FROM delivery_queue WHERE acknowledgment_key = ?1 AND id != ?2 LIMIT 1`
  )
    .bind(acknowledgmentKey, deliveryId)
    .first<{ id: string }>();
  if (keyConflict) {
    return errorResponse(
      409,
      'DUPLICATE_ACKNOWLEDGMENT_KEY',
      'This acknowledgmentKey has already been bound to another delivery item.'
    );
  }

  const nowIso = new Date().toISOString();
  const updated = await env.DB.prepare(
    `UPDATE delivery_queue
     SET delivery_status = 'delivered',
         acknowledgment_key = ?1,
         game_tx_id = ?2,
         delivered_by_server = ?3,
         delivered_at = ?4,
         claim_token = NULL,
         lease_expires_at = NULL,
         next_retry_at = NULL,
         last_error_code = NULL,
         last_error_message = NULL,
         updated_at = ?4
     WHERE id = ?5 AND delivery_status = 'claimed' AND claim_token = ?6
     RETURNING *`
  )
    .bind(acknowledgmentKey, gameTxId, authCheck.auth.serverId, nowIso, deliveryId, claimToken)
    .first<DeliveryQueueRow>();

  if (!updated) {
    return errorResponse(
      409,
      'CLAIM_CONFLICT',
      'Delivery lock changed concurrently; refresh pending queue before retrying.'
    );
  }

  await recordDeliveryLog(env.DB, {
    deliveryId: updated.id,
    orderId: updated.order_id,
    eventType: 'delivered',
    serverId: authCheck.auth.serverId,
    attemptNumber: updated.attempt_count,
    claimToken,
    details: { acknowledgmentKey, gameTxId, deliveredNote },
  });

  await syncOrderAggregateDeliveryStatus(env.DB, updated.order_id);

  return jsonResponse({
    acknowledged: true,
    idempotent: false,
    alreadyDelivered: false,
    delivery: serializeGameDelivery(updated, {
      liveLinkedPlayerId: existing.live_player_id,
      paidAt: existing.order_paid_at,
    }),
  });
}

export async function handleGameFailDelivery(
  request: Request,
  env: Env,
  deliveryId: string
): Promise<Response> {
  const bounded = await readBoundedText(request);
  if (!bounded.ok) return bounded.response;

  const authCheck = await requireGameServerAuth(request, env, bounded.text, 'game:fail');
  if (!authCheck.ok) return authCheck.response;

  const parsed = parseJsonString<{
    claimToken?: unknown;
    reason?: unknown;
    errorCode?: unknown;
    errorMessage?: unknown;
    retryAfterSeconds?: unknown;
  }>(bounded.text);
  if (!parsed.ok) return parsed.response;

  const claimToken =
    typeof parsed.data.claimToken === 'string' ? parsed.data.claimToken.trim() : '';
  const reason =
    typeof parsed.data.reason === 'string'
      ? (parsed.data.reason.trim() as DeliveryFailReason)
      : ('' as DeliveryFailReason);

  if (!ALLOWED_FAIL_REASONS.has(reason)) {
    return errorResponse(
      400,
      'INVALID_FAIL_REASON',
      'reason must be player_offline, player_not_linked, temporary_outage, engine_error, or permanent_rejection.'
    );
  }

  const errorMessage =
    typeof parsed.data.errorMessage === 'string' ? parsed.data.errorMessage.trim() : '';
  if (errorMessage.length < 3 || errorMessage.length > 300) {
    return errorResponse(
      400,
      'INVALID_ERROR_MESSAGE',
      'errorMessage must be 3-300 characters describing the failure or defer reason.'
    );
  }

  const defaultErrCode =
    reason === 'player_offline'
      ? 'PLAYER_OFFLINE'
      : reason === 'player_not_linked'
      ? 'PLAYER_NOT_LINKED'
      : reason === 'temporary_outage'
      ? 'TEMPORARY_OUTAGE'
      : reason === 'engine_error'
      ? 'ENGINE_ERROR'
      : 'PERMANENT_REJECTION';

  const errorCode =
    typeof parsed.data.errorCode === 'string' && parsed.data.errorCode.trim()
      ? parsed.data.errorCode.trim().slice(0, 64)
      : defaultErrCode;

  const existing = await env.DB.prepare(
    `SELECT dq.*, o.paid_at AS order_paid_at, pp.external_player_id AS live_player_id
     FROM delivery_queue dq
     LEFT JOIN orders o ON o.id = dq.order_id
     LEFT JOIN player_profiles pp ON pp.user_id = dq.user_id
     WHERE dq.id = ?1 LIMIT 1`
  )
    .bind(deliveryId)
    .first<
      DeliveryQueueRow & {
        order_paid_at: string | null;
        live_player_id: string | null;
      }
    >();

  if (!existing) {
    return errorResponse(404, 'DELIVERY_NOT_FOUND', 'Delivery item not found.');
  }
  if (existing.delivery_status === 'delivered') {
    return errorResponse(
      409,
      'ALREADY_DELIVERED',
      'Delivered items cannot be marked failed or deferred.'
    );
  }
  if (
    existing.delivery_status !== 'claimed' ||
    !existing.claim_token ||
    !claimToken ||
    !(await timingSafeEqualStrings(existing.claim_token, claimToken))
  ) {
    return errorResponse(
      409,
      'CLAIM_TOKEN_MISMATCH',
      'Active claimToken does not match or delivery lease already expired.'
    );
  }

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  const rawRetrySec = Number(parsed.data.retryAfterSeconds);
  const hasExplicitRetry =
    Number.isFinite(rawRetrySec) && Number.isInteger(rawRetrySec) && rawRetrySec >= 1;

  if (reason === 'player_offline' || reason === 'player_not_linked') {
    const deferSeconds = hasExplicitRetry
      ? Math.max(5, Math.min(3600, rawRetrySec))
      : 120;
    const nextRetryAt = new Date(nowMs + deferSeconds * 1000).toISOString();

    // Offline / unlinked defers refund the claim attempt counter so players aren't penalized
    const updated = await env.DB.prepare(
      `UPDATE delivery_queue
       SET delivery_status = 'deferred',
           attempt_count = CASE WHEN attempt_count > 0 THEN attempt_count - 1 ELSE 0 END,
           claim_token = NULL,
           lease_expires_at = NULL,
           next_retry_at = ?1,
           last_error_code = ?2,
           last_error_message = ?3,
           updated_at = ?4
       WHERE id = ?5 AND delivery_status = 'claimed' AND claim_token = ?6
       RETURNING *`
    )
      .bind(nextRetryAt, errorCode, errorMessage, nowIso, deliveryId, claimToken)
      .first<DeliveryQueueRow>();

    if (!updated) {
      return errorResponse(409, 'CLAIM_CONFLICT', 'Delivery lock changed concurrently.');
    }

    await recordDeliveryLog(env.DB, {
      deliveryId: updated.id,
      orderId: updated.order_id,
      eventType: 'deferred',
      serverId: authCheck.auth.serverId,
      attemptNumber: updated.attempt_count,
      claimToken,
      errorCode,
      errorMessage,
      details: { reason, nextRetryAt, deferSeconds },
    });

    return jsonResponse({
      recorded: true,
      retryScheduled: true,
      nextRetryAt,
      delivery: serializeGameDelivery(updated, {
        liveLinkedPlayerId: existing.live_player_id,
        paidAt: existing.order_paid_at,
      }),
    });
  }

  if (reason === 'permanent_rejection') {
    const updated = await env.DB.prepare(
      `UPDATE delivery_queue
       SET delivery_status = 'hold',
           claim_token = NULL,
           lease_expires_at = NULL,
           next_retry_at = NULL,
           last_error_code = ?1,
           last_error_message = ?2,
           updated_at = ?3
       WHERE id = ?4 AND delivery_status = 'claimed' AND claim_token = ?5
       RETURNING *`
    )
      .bind(errorCode, errorMessage, nowIso, deliveryId, claimToken)
      .first<DeliveryQueueRow>();

    if (!updated) {
      return errorResponse(409, 'CLAIM_CONFLICT', 'Delivery lock changed concurrently.');
    }

    await recordDeliveryLog(env.DB, {
      deliveryId: updated.id,
      orderId: updated.order_id,
      eventType: 'held',
      serverId: authCheck.auth.serverId,
      attemptNumber: updated.attempt_count,
      claimToken,
      errorCode,
      errorMessage,
      details: { reason },
    });

    await env.DB.prepare(
      `UPDATE orders
       SET delivery_note = COALESCE(delivery_note, ?1), updated_at = ?2
       WHERE id = ?3`
    )
      .bind(`[Game Hold: ${errorCode}] ${errorMessage}`.slice(0, 240), nowIso, updated.order_id)
      .run();
    await syncOrderAggregateDeliveryStatus(env.DB, updated.order_id);

    return jsonResponse({
      recorded: true,
      retryScheduled: false,
      nextRetryAt: null,
      delivery: serializeGameDelivery(updated, {
        liveLinkedPlayerId: existing.live_player_id,
        paidAt: existing.order_paid_at,
      }),
    });
  }

  // temporary_outage | engine_error -> exponential backoff while attempts remain
  const retriesExhausted = existing.attempt_count >= existing.max_attempts;
  const backoffSeconds = hasExplicitRetry
    ? Math.max(5, Math.min(86400, rawRetrySec))
    : Math.min(3600, 30 * 2 ** Math.max(0, existing.attempt_count - 1));
  const nextRetryAt = retriesExhausted
    ? null
    : new Date(nowMs + backoffSeconds * 1000).toISOString();

  const updated = await env.DB.prepare(
    `UPDATE delivery_queue
     SET delivery_status = 'failed',
         claim_token = NULL,
         lease_expires_at = NULL,
         next_retry_at = ?1,
         last_error_code = ?2,
         last_error_message = ?3,
         updated_at = ?4
     WHERE id = ?5 AND delivery_status = 'claimed' AND claim_token = ?6
     RETURNING *`
  )
    .bind(nextRetryAt, errorCode, errorMessage, nowIso, deliveryId, claimToken)
    .first<DeliveryQueueRow>();

  if (!updated) {
    return errorResponse(409, 'CLAIM_CONFLICT', 'Delivery lock changed concurrently.');
  }

  await recordDeliveryLog(env.DB, {
    deliveryId: updated.id,
    orderId: updated.order_id,
    eventType: 'failed',
    serverId: authCheck.auth.serverId,
    attemptNumber: updated.attempt_count,
    claimToken,
    errorCode,
    errorMessage,
    details: { reason, backoffSeconds, retriesExhausted, nextRetryAt },
  });

  return jsonResponse({
    recorded: true,
    retryScheduled: !retriesExhausted,
    retriesExhausted,
    nextRetryAt,
    delivery: serializeGameDelivery(updated, {
      liveLinkedPlayerId: existing.live_player_id,
      paidAt: existing.order_paid_at,
    }),
  });
}
