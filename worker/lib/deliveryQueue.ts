import type {
  DeliveryLogRow,
  DeliveryQueueRow,
  DeliveryStatus,
  GameDeliveryStatus,
  OrderItemRow,
  OrderRow,
} from '../types';

export interface SerializedGameDelivery {
  deliveryId: string;
  orderId: string;
  orderItemId: string;
  userId: string;
  playerIdentifier: string | null;
  playerLinkStatus: 'linked' | 'unlinked';
  targetHandle: string;
  productId: string;
  productSlug: string;
  productName: string;
  quantity: number;
  geCoinsTotal: number;
  deliveryStatus: GameDeliveryStatus;
  attemptCount: number;
  maxAttempts: number;
  claimedByServer: string | null;
  leaseExpiresAt: string | null;
  nextRetryAt: string | null;
  lastErrorCode: string | null;
  lastErrorMessage: string | null;
  acknowledgmentKey: string | null;
  gameTxId: string | null;
  deliveredByServer: string | null;
  deliveredAt: string | null;
  isSandbox: boolean;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export function serializeGameDelivery(
  row: DeliveryQueueRow,
  opts: { liveLinkedPlayerId?: string | null; paidAt?: string | null } = {}
): SerializedGameDelivery {
  const playerIdentifier = opts.liveLinkedPlayerId ?? row.player_identifier ?? null;
  return {
    deliveryId: row.id,
    orderId: row.order_id,
    orderItemId: row.order_item_id,
    userId: row.user_id,
    playerIdentifier,
    playerLinkStatus: playerIdentifier ? 'linked' : 'unlinked',
    targetHandle: row.target_handle,
    productId: row.product_id,
    productSlug: row.product_slug,
    productName: row.product_name,
    quantity: row.quantity,
    geCoinsTotal: row.ge_coins_total,
    deliveryStatus: row.delivery_status,
    attemptCount: row.attempt_count,
    maxAttempts: row.max_attempts,
    claimedByServer: row.claimed_by_server,
    leaseExpiresAt: row.lease_expires_at,
    nextRetryAt: row.next_retry_at,
    lastErrorCode: row.last_error_code,
    lastErrorMessage: row.last_error_message,
    acknowledgmentKey: row.acknowledgment_key,
    gameTxId: row.game_tx_id,
    deliveredByServer: row.delivered_by_server,
    deliveredAt: row.delivered_at,
    isSandbox: row.is_sandbox === 1,
    paidAt: opts.paidAt ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function recordDeliveryLog(
  db: D1Database,
  entry: {
    deliveryId: string;
    orderId: string;
    eventType: DeliveryLogRow['event_type'];
    serverId?: string | null;
    attemptNumber?: number;
    claimToken?: string | null;
    errorCode?: string | null;
    errorMessage?: string | null;
    details?: Record<string, unknown>;
  }
): Promise<void> {
  const logId = `dlog_${crypto.randomUUID().replace(/-/g, '').slice(0, 18)}`;
  const nowIso = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO delivery_logs (
        id, delivery_id, order_id, event_type, server_id, attempt_number,
        claim_token, error_code, error_message, details_json, created_at
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)`
    )
    .bind(
      logId,
      entry.deliveryId,
      entry.orderId,
      entry.eventType,
      entry.serverId ?? null,
      entry.attemptNumber ?? 0,
      entry.claimToken ?? null,
      entry.errorCode ?? null,
      entry.errorMessage ? entry.errorMessage.slice(0, 300) : null,
      JSON.stringify(entry.details ?? {}),
      nowIso
    )
    .run();
}

/**
 * Creates idempotent per-item fulfillment queue rows ONLY for server-verified
 * settled orders (status='paid' and payment_status='paid').
 */
export async function enqueueVerifiedOrderDeliveries(
  db: D1Database,
  orderId: string
): Promise<{ enqueuedCount: number; skippedReason?: string }> {
  const order = await db
    .prepare(
      `SELECT o.*, pp.external_player_id AS live_external_player_id
       FROM orders o
       LEFT JOIN player_profiles pp ON pp.user_id = o.user_id
       WHERE o.id = ?1 LIMIT 1`
    )
    .bind(orderId)
    .first<OrderRow & { live_external_player_id: string | null }>();

  if (!order) {
    return { enqueuedCount: 0, skippedReason: 'ORDER_NOT_FOUND' };
  }

  if (order.status !== 'paid' || order.payment_status !== 'paid' || !order.paid_at) {
    return { enqueuedCount: 0, skippedReason: 'PAYMENT_NOT_VERIFIED' };
  }

  if (
    order.delivery_status === 'delivered' ||
    order.delivery_status === 'canceled' ||
    order.delivery_status === 'hold'
  ) {
    return { enqueuedCount: 0, skippedReason: `ORDER_STATUS_${order.delivery_status.toUpperCase()}` };
  }

  const itemsRes = await db
    .prepare(`SELECT * FROM order_items WHERE order_id = ?1`)
    .bind(order.id)
    .all<OrderItemRow>();

  const items = itemsRes.results ?? [];
  if (items.length === 0) {
    return { enqueuedCount: 0, skippedReason: 'NO_ORDER_ITEMS' };
  }

  const playerIdentifier = order.live_external_player_id ?? order.external_player_id_snapshot ?? null;
  const nowIso = new Date().toISOString();
  let enqueuedCount = 0;

  for (const item of items) {
    if (item.quantity < 1) continue;
    const deliveryId = `dlv_${item.id.replace(/^oi_/, '')}`;
    const totalCoins = Math.max(0, item.ge_coins_snapshot * item.quantity);

    const insertRes = await db
      .prepare(
        `INSERT OR IGNORE INTO delivery_queue (
          id, order_id, order_item_id, user_id, product_id, product_slug, product_name,
          quantity, ge_coins_total, target_handle, player_identifier, is_sandbox,
          delivery_status, attempt_count, max_attempts, created_at, updated_at
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, 'pending', 0, 10, ?13, ?13)`
      )
      .bind(
        deliveryId,
        order.id,
        item.id,
        order.user_id,
        item.product_id,
        item.product_slug_snapshot,
        item.product_name_snapshot,
        item.quantity,
        totalCoins,
        order.target_handle,
        playerIdentifier,
        order.is_demo === 1 ? 1 : 0,
        nowIso
      )
      .run();

    if ((insertRes.meta?.changes ?? 0) > 0) {
      enqueuedCount += 1;
      await recordDeliveryLog(db, {
        deliveryId,
        orderId: order.id,
        eventType: 'enqueued',
        attemptNumber: 0,
        details: {
          productId: item.product_id,
          quantity: item.quantity,
          isSandbox: order.is_demo === 1,
          hasLinkedPlayerId: Boolean(playerIdentifier),
        },
      });
    }
  }

  return { enqueuedCount };
}

export async function syncOrderAggregateDeliveryStatus(
  db: D1Database,
  orderId: string
): Promise<void> {
  const agg = await db
    .prepare(
      `SELECT
         COUNT(*) AS total_count,
         SUM(CASE WHEN delivery_status = 'delivered' THEN 1 ELSE 0 END) AS delivered_count,
         SUM(CASE WHEN delivery_status = 'claimed' THEN 1 ELSE 0 END) AS claimed_count,
         SUM(CASE WHEN delivery_status = 'hold' THEN 1 ELSE 0 END) AS hold_count,
         SUM(CASE WHEN delivery_status = 'canceled' THEN 1 ELSE 0 END) AS canceled_count
       FROM delivery_queue
       WHERE order_id = ?1`
    )
    .bind(orderId)
    .first<{
      total_count: number;
      delivered_count: number | null;
      claimed_count: number | null;
      hold_count: number | null;
      canceled_count: number | null;
    }>();

  const total = agg?.total_count ?? 0;
  if (total === 0) return;

  const delivered = agg?.delivered_count ?? 0;
  const claimed = agg?.claimed_count ?? 0;
  const held = agg?.hold_count ?? 0;
  const nowIso = new Date().toISOString();

  if (delivered === total) {
    await db
      .prepare(
        `UPDATE orders
         SET delivery_status = 'delivered',
             delivered_at = COALESCE(delivered_at, ?1),
             updated_at = ?1
         WHERE id = ?2 AND delivery_status NOT IN ('delivered', 'canceled')`
      )
      .bind(nowIso, orderId)
      .run();
    return;
  }

  if (claimed > 0) {
    await db
      .prepare(
        `UPDATE orders
         SET delivery_status = 'queued',
             updated_at = ?1
         WHERE id = ?2 AND delivery_status = 'pending'`
      )
      .bind(nowIso, orderId)
      .run();
    return;
  }

  if (held === total) {
    await db
      .prepare(
        `UPDATE orders
         SET delivery_status = 'hold',
             updated_at = ?1
         WHERE id = ?2 AND delivery_status NOT IN ('delivered', 'canceled', 'hold')`
      )
      .bind(nowIso, orderId)
      .run();
  }
}

export async function syncQueueFromAdminOrderUpdate(
  db: D1Database,
  orderId: string,
  nextStatus: DeliveryStatus,
  actorUsername: string,
  note: string | null
): Promise<void> {
  const rowsRes = await db
    .prepare(`SELECT * FROM delivery_queue WHERE order_id = ?1`)
    .bind(orderId)
    .all<DeliveryQueueRow>();
  const rows = rowsRes.results ?? [];
  if (rows.length === 0) return;

  const nowIso = new Date().toISOString();

  for (const row of rows) {
    if (row.delivery_status === 'delivered') {
      continue;
    }

    if (nextStatus === 'canceled' || nextStatus === 'hold') {
      await db
        .prepare(
          `UPDATE delivery_queue
           SET delivery_status = ?1,
               claim_token = NULL,
               lease_expires_at = NULL,
               next_retry_at = NULL,
               last_error_code = ?2,
               last_error_message = ?3,
               updated_at = ?4
           WHERE id = ?5 AND delivery_status != 'delivered'`
        )
        .bind(
          nextStatus,
          `ADMIN_${nextStatus.toUpperCase()}`,
          note ?? `Marked '${nextStatus}' by admin @${actorUsername}`,
          nowIso,
          row.id
        )
        .run();

      await recordDeliveryLog(db, {
        deliveryId: row.id,
        orderId,
        eventType: nextStatus === 'canceled' ? 'canceled' : 'held',
        serverId: `admin:${actorUsername}`,
        attemptNumber: row.attempt_count,
        errorMessage: note ?? undefined,
      });
    } else if (nextStatus === 'delivered') {
      const ackKey = `admin_override_${orderId}_${row.order_item_id}`;
      await db
        .prepare(
          `UPDATE delivery_queue
           SET delivery_status = 'delivered',
               claim_token = NULL,
               lease_expires_at = NULL,
               next_retry_at = NULL,
               acknowledgment_key = COALESCE(acknowledgment_key, ?1),
               delivered_by_server = ?2,
               delivered_at = COALESCE(delivered_at, ?3),
               updated_at = ?3
           WHERE id = ?4 AND delivery_status != 'delivered'`
        )
        .bind(ackKey, `admin:${actorUsername}`, nowIso, row.id)
        .run();

      await recordDeliveryLog(db, {
        deliveryId: row.id,
        orderId,
        eventType: 'delivered',
        serverId: `admin:${actorUsername}`,
        attemptNumber: row.attempt_count,
        details: { adminOverride: true, note },
      });
    } else if (nextStatus === 'pending' || nextStatus === 'queued') {
      if (
        row.delivery_status === 'hold' ||
        row.delivery_status === 'failed' ||
        row.delivery_status === 'deferred'
      ) {
        await db
          .prepare(
            `UPDATE delivery_queue
             SET delivery_status = 'pending',
                 claim_token = NULL,
                 lease_expires_at = NULL,
                 next_retry_at = NULL,
                 attempt_count = 0,
                 last_error_code = NULL,
                 last_error_message = NULL,
                 updated_at = ?1
             WHERE id = ?2 AND delivery_status IN ('hold', 'failed', 'deferred')`
          )
          .bind(nowIso, row.id)
          .run();

        await recordDeliveryLog(db, {
          deliveryId: row.id,
          orderId,
          eventType: 'requeued',
          serverId: `admin:${actorUsername}`,
          attemptNumber: 0,
          details: { note },
        });
      }
    }
  }
}

export async function syncQueuePlayerIdentifierOnProfileLink(
  db: D1Database,
  userId: string,
  externalPlayerId: string | null
): Promise<void> {
  const nowIso = new Date().toISOString();
  if (!externalPlayerId) {
    await db
      .prepare(
        `UPDATE delivery_queue
         SET player_identifier = NULL, updated_at = ?1
         WHERE user_id = ?2 AND delivery_status IN ('pending', 'deferred', 'failed')`
      )
      .bind(nowIso, userId)
      .run();
    return;
  }

  await db
    .prepare(
      `UPDATE delivery_queue
       SET player_identifier = ?1,
           delivery_status = CASE
             WHEN delivery_status = 'deferred' AND last_error_code = 'PLAYER_NOT_LINKED' THEN 'pending'
             ELSE delivery_status
           END,
           next_retry_at = CASE
             WHEN delivery_status = 'deferred' AND last_error_code = 'PLAYER_NOT_LINKED' THEN NULL
             ELSE next_retry_at
           END,
           last_error_code = CASE
             WHEN delivery_status = 'deferred' AND last_error_code = 'PLAYER_NOT_LINKED' THEN NULL
             ELSE last_error_code
           END,
           last_error_message = CASE
             WHEN delivery_status = 'deferred' AND last_error_code = 'PLAYER_NOT_LINKED' THEN NULL
             ELSE last_error_message
           END,
           updated_at = ?2
       WHERE user_id = ?3 AND delivery_status IN ('pending', 'deferred', 'failed')`
    )
    .bind(externalPlayerId, nowIso, userId)
    .run();
}
