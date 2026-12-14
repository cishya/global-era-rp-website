import { errorResponse, jsonResponse, readJsonBody } from '../lib/http';
import { enforceRateLimit } from '../lib/rateLimit';
import { validateCheckoutItems, validateIdempotencyKey } from '../lib/validation';
import { resolvePaymentAdapter, resolvePaymentRuntime } from '../payments/adapter';
import type { OrderItemRow, OrderRow, PaymentAttemptRow, ProductRow } from '../types';
import { requireAuth } from './auth';

export interface SerializedOrderItem {
  id: string;
  productId: string;
  productSlug: string;
  productName: string;
  unitPriceCents: number;
  unitPriceUsd: number;
  geCoinsPerUnit: number;
  quantity: number;
  lineTotalCents: number;
  lineTotalUsd: number;
}

export interface SerializedPaymentAttempt {
  id: string;
  provider: string;
  attemptNumber: number;
  providerSessionId: string | null;
  status: PaymentAttemptRow['status'];
  errorMessage: string | null;
  createdAt: string;
}

export interface SerializedOrder {
  id: string;
  status: OrderRow['status'];
  paymentStatus: OrderRow['payment_status'];
  paymentProvider: string;
  subtotalCents: number;
  subtotalUsd: number;
  totalGeCoins: number;
  currencyCode: string;
  targetHandle: string;
  externalPlayerIdSnapshot: string | null;
  providerCheckoutId: string | null;
  failureReason: string | null;
  isDemo: boolean;
  deliveryStatus: OrderRow['delivery_status'];
  deliveryNote: string | null;
  deliveredAt: string | null;
  createdAt: string;
  updatedAt: string;
  paidAt: string | null;
  canceledAt: string | null;
  items: SerializedOrderItem[];
  attempts?: SerializedPaymentAttempt[];
}

export function serializeOrder(
  order: OrderRow,
  items: OrderItemRow[],
  attempts?: PaymentAttemptRow[]
): SerializedOrder {
  return {
    id: order.id,
    status: order.status,
    paymentStatus: order.payment_status,
    paymentProvider: order.payment_provider,
    subtotalCents: order.subtotal_cents,
    subtotalUsd: Number((order.subtotal_cents / 100).toFixed(2)),
    totalGeCoins: order.total_ge_coins,
    currencyCode: order.currency_code,
    targetHandle: order.target_handle,
    externalPlayerIdSnapshot: order.external_player_id_snapshot,
    providerCheckoutId: order.provider_checkout_id,
    failureReason: order.failure_reason,
    isDemo: order.is_demo === 1,
    deliveryStatus: order.delivery_status ?? 'pending',
    deliveryNote: order.delivery_note ?? null,
    deliveredAt: order.delivered_at ?? null,
    createdAt: order.created_at,
    updatedAt: order.updated_at,
    paidAt: order.paid_at,
    canceledAt: order.canceled_at,
    items: items.map((item) => ({
      id: item.id,
      productId: item.product_id,
      productSlug: item.product_slug_snapshot,
      productName: item.product_name_snapshot,
      unitPriceCents: item.unit_price_cents,
      unitPriceUsd: Number((item.unit_price_cents / 100).toFixed(2)),
      geCoinsPerUnit: item.ge_coins_snapshot,
      quantity: item.quantity,
      lineTotalCents: item.line_total_cents,
      lineTotalUsd: Number((item.line_total_cents / 100).toFixed(2)),
    })),
    ...(attempts
      ? {
          attempts: attempts.map((a) => ({
            id: a.id,
            provider: a.provider,
            attemptNumber: a.attempt_number,
            providerSessionId: a.provider_session_id,
            status: a.status,
            errorMessage: a.error_message,
            createdAt: a.created_at,
          })),
        }
      : {}),
  };
}

async function fetchOrderWithChildren(
  db: D1Database,
  orderId: string
): Promise<{
  order: OrderRow;
  items: OrderItemRow[];
  attempts: PaymentAttemptRow[];
} | null> {
  const order = await db
    .prepare(`SELECT * FROM orders WHERE id = ?1 LIMIT 1`)
    .bind(orderId)
    .first<OrderRow>();
  if (!order) return null;

  const [itemsRes, attemptsRes] = await Promise.all([
    db
      .prepare(`SELECT * FROM order_items WHERE order_id = ?1`)
      .bind(orderId)
      .all<OrderItemRow>(),
    db
      .prepare(`SELECT * FROM payment_attempts WHERE order_id = ?1 ORDER BY attempt_number DESC`)
      .bind(orderId)
      .all<PaymentAttemptRow>(),
  ]);

  return {
    order,
    items: itemsRes.results ?? [],
    attempts: attemptsRes.results ?? [],
  };
}

export async function handleCreateOrder(request: Request, env: Env): Promise<Response> {
  const auth = await requireAuth(request, env);
  if (!auth.ok) return auth.response;

  const rate = await enforceRateLimit(
    env.DB,
    request,
    { scope: 'orders:create', limit: 15, windowSeconds: 300 },
    auth.session.user.id
  );
  if (!rate.allowed) return rate.response;

  const parsed = await readJsonBody<{
    items?: unknown;
    targetHandle?: unknown;
    idempotencyKey?: unknown;
  }>(request);
  if (!parsed.ok) return parsed.response;

  const itemsCheck = validateCheckoutItems(parsed.data.items);
  if (!itemsCheck.ok) return errorResponse(400, 'INVALID_CART_ITEMS', itemsCheck.error);

  const idempotencyCheck = validateIdempotencyKey(parsed.data.idempotencyKey);
  if (!idempotencyCheck.ok) {
    return errorResponse(400, 'INVALID_IDEMPOTENCY_KEY', idempotencyCheck.error);
  }

  const rawHandle =
    typeof parsed.data.targetHandle === 'string' && parsed.data.targetHandle.trim()
      ? parsed.data.targetHandle.trim()
      : `@${auth.session.user.username}`;

  if (rawHandle.length < 2 || rawHandle.length > 64) {
    return errorResponse(
      400,
      'INVALID_TARGET_HANDLE',
      'Target Citizen handle must be between 2 and 64 characters.'
    );
  }

  // Deduplicate existing order with identical user + idempotency key
  const existingOrder = await env.DB.prepare(
    `SELECT * FROM orders WHERE user_id = ?1 AND idempotency_key = ?2 LIMIT 1`
  )
    .bind(auth.session.user.id, idempotencyCheck.data)
    .first<OrderRow>();

  if (existingOrder) {
    const existingBundle = await fetchOrderWithChildren(env.DB, existingOrder.id);
    return jsonResponse(
      {
        order: serializeOrder(
          existingOrder,
          existingBundle?.items ?? [],
          existingBundle?.attempts ?? []
        ),
        deduplicated: true,
        paymentRuntime: resolvePaymentRuntime(env),
      },
      200
    );
  }

  // Authoritative server-side product & price lookup from D1
  const placeholders = itemsCheck.data.map((_, i) => `?${i + 1}`).join(', ');
  const productRowsRes = await env.DB.prepare(
    `SELECT * FROM products WHERE is_active = 1 AND id IN (${placeholders})`
  )
    .bind(...itemsCheck.data.map((i) => i.productId))
    .all<ProductRow>();

  const productMap = new Map<string, ProductRow>(
    (productRowsRes.results ?? []).map((p) => [p.id, p])
  );

  let subtotalCents = 0;
  let totalGeCoins = 0;
  const orderItemsToInsert: {
    id: string;
    productId: string;
    productSlug: string;
    productName: string;
    unitPriceCents: number;
    geCoins: number;
    quantity: number;
    lineTotalCents: number;
  }[] = [];

  for (const reqItem of itemsCheck.data) {
    const prod = productMap.get(reqItem.productId);
    if (!prod) {
      return errorResponse(
        400,
        'PRODUCT_UNAVAILABLE',
        `Product '${reqItem.productId}' does not exist or is inactive.`
      );
    }
    const lineTotal = prod.sample_price_cents * reqItem.quantity;
    const coinPerUnit = prod.ge_coins_included ?? 0;
    subtotalCents += lineTotal;
    totalGeCoins += coinPerUnit * reqItem.quantity;
    orderItemsToInsert.push({
      id: `oi_${crypto.randomUUID()}`,
      productId: prod.id,
      productSlug: prod.slug,
      productName: prod.name,
      unitPriceCents: prod.sample_price_cents,
      geCoins: coinPerUnit,
      quantity: reqItem.quantity,
      lineTotalCents: lineTotal,
    });
  }

  const orderId = `ord_${crypto.randomUUID().replace(/-/g, '').slice(0, 18)}`;
  const attemptId = `pay_${crypto.randomUUID()}`;
  const origin = new URL(request.url).origin;
  const adapter = resolvePaymentAdapter(env);

  const sessionResult = await adapter.createCheckoutSession({
    orderId,
    userId: auth.session.user.id,
    attemptNumber: 1,
    amountCents: subtotalCents,
    currencyCode: 'USD',
    idempotencyKey: idempotencyCheck.data,
    items: orderItemsToInsert.map((i) => ({
      name: i.productName,
      unitPriceCents: i.unitPriceCents,
      quantity: i.quantity,
    })),
    returnUrl: `${origin}/shop/orders/${orderId}`,
    cancelUrl: `${origin}/shop/orders/${orderId}`,
  });

  const nowIso = new Date().toISOString();
  const attemptStatus =
    sessionResult.nextPaymentStatus === 'pending' ? 'pending' : 'unconfigured';

  const statements: D1PreparedStatement[] = [
    env.DB.prepare(
      `INSERT INTO orders (
        id, user_id, status, payment_status, payment_provider,
        subtotal_cents, total_ge_coins, currency_code,
        target_handle, external_player_id_snapshot,
        idempotency_key, provider_checkout_id, failure_reason,
        is_demo, created_at, updated_at
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'USD', ?8, ?9, ?10, ?11, NULL, 1, ?12, ?12)`
    ).bind(
      orderId,
      auth.session.user.id,
      sessionResult.nextStatus,
      sessionResult.nextPaymentStatus,
      sessionResult.provider,
      subtotalCents,
      totalGeCoins,
      rawHandle,
      auth.session.profile.externalPlayerId,
      idempotencyCheck.data,
      sessionResult.providerSessionId,
      nowIso
    ),
    ...orderItemsToInsert.map((item) =>
      env.DB.prepare(
        `INSERT INTO order_items (
          id, order_id, product_id, product_slug_snapshot,
          product_name_snapshot, unit_price_cents, ge_coins_snapshot,
          quantity, line_total_cents
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`
      ).bind(
        item.id,
        orderId,
        item.productId,
        item.productSlug,
        item.productName,
        item.unitPriceCents,
        item.geCoins,
        item.quantity,
        item.lineTotalCents
      )
    ),
    env.DB.prepare(
      `INSERT INTO payment_attempts (
        id, order_id, provider, attempt_number, idempotency_key,
        provider_session_id, status, error_message, created_at, updated_at
      ) VALUES (?1, ?2, ?3, 1, ?4, ?5, ?6, NULL, ?7, ?7)`
    ).bind(
      attemptId,
      orderId,
      sessionResult.provider,
      `${idempotencyCheck.data}:attempt:1`,
      sessionResult.providerSessionId,
      attemptStatus,
      nowIso
    ),
  ];

  try {
    await env.DB.batch(statements);
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.toLowerCase().includes('unique')) {
      const raced = await env.DB.prepare(
        `SELECT * FROM orders WHERE user_id = ?1 AND idempotency_key = ?2 LIMIT 1`
      )
        .bind(auth.session.user.id, idempotencyCheck.data)
        .first<OrderRow>();
      if (raced) {
        const bundle = await fetchOrderWithChildren(env.DB, raced.id);
        return jsonResponse(
          {
            order: serializeOrder(raced, bundle?.items ?? [], bundle?.attempts ?? []),
            deduplicated: true,
            paymentRuntime: resolvePaymentRuntime(env),
          },
          200
        );
      }
    }
    throw err;
  }

  const createdBundle = await fetchOrderWithChildren(env.DB, orderId);
  if (!createdBundle) {
    return errorResponse(500, 'ORDER_READ_ERROR', 'Created order could not be loaded.');
  }

  return jsonResponse(
    {
      order: serializeOrder(
        createdBundle.order,
        createdBundle.items,
        createdBundle.attempts
      ),
      deduplicated: false,
      checkoutSession: sessionResult,
      paymentRuntime: resolvePaymentRuntime(env),
    },
    201
  );
}

export async function handleListOrders(request: Request, env: Env): Promise<Response> {
  const auth = await requireAuth(request, env);
  if (!auth.ok) return auth.response;

  const ordersRes = await env.DB.prepare(
    `SELECT * FROM orders WHERE user_id = ?1 ORDER BY created_at DESC LIMIT 50`
  )
    .bind(auth.session.user.id)
    .all<OrderRow>();

  const orders = ordersRes.results ?? [];
  if (orders.length === 0) {
    return jsonResponse({
      orders: [],
      paymentRuntime: resolvePaymentRuntime(env),
    });
  }

  const idsPlaceholders = orders.map((_, idx) => `?${idx + 1}`).join(', ');
  const itemsRes = await env.DB.prepare(
    `SELECT * FROM order_items WHERE order_id IN (${idsPlaceholders})`
  )
    .bind(...orders.map((o) => o.id))
    .all<OrderItemRow>();

  const itemsByOrder = new Map<string, OrderItemRow[]>();
  for (const item of itemsRes.results ?? []) {
    const arr = itemsByOrder.get(item.order_id) ?? [];
    arr.push(item);
    itemsByOrder.set(item.order_id, arr);
  }

  return jsonResponse({
    orders: orders.map((order) => serializeOrder(order, itemsByOrder.get(order.id) ?? [])),
    paymentRuntime: resolvePaymentRuntime(env),
  });
}

export async function handleGetOrder(
  request: Request,
  env: Env,
  orderId: string
): Promise<Response> {
  const auth = await requireAuth(request, env);
  if (!auth.ok) return auth.response;

  const bundle = await fetchOrderWithChildren(env.DB, orderId);
  if (!bundle) {
    return errorResponse(404, 'ORDER_NOT_FOUND', 'Order not found.');
  }
  if (bundle.order.user_id !== auth.session.user.id) {
    return errorResponse(
      403,
      'FORBIDDEN',
      'You do not have permission to access this order.'
    );
  }

  return jsonResponse({
    order: serializeOrder(bundle.order, bundle.items, bundle.attempts),
    paymentRuntime: resolvePaymentRuntime(env),
  });
}

export async function handleRetryOrderPayment(
  request: Request,
  env: Env,
  orderId: string
): Promise<Response> {
  const auth = await requireAuth(request, env);
  if (!auth.ok) return auth.response;

  const rate = await enforceRateLimit(
    env.DB,
    request,
    { scope: 'orders:retry', limit: 15, windowSeconds: 300 },
    auth.session.user.id
  );
  if (!rate.allowed) return rate.response;

  const parsed = await readJsonBody<{ idempotencyKey?: unknown }>(request);
  if (!parsed.ok) return parsed.response;

  const idempotencyCheck = validateIdempotencyKey(parsed.data.idempotencyKey);
  if (!idempotencyCheck.ok) {
    return errorResponse(400, 'INVALID_IDEMPOTENCY_KEY', idempotencyCheck.error);
  }

  const bundle = await fetchOrderWithChildren(env.DB, orderId);
  if (!bundle) {
    return errorResponse(404, 'ORDER_NOT_FOUND', 'Order not found.');
  }
  if (bundle.order.user_id !== auth.session.user.id) {
    return errorResponse(403, 'FORBIDDEN', 'You do not own this order.');
  }

  if (bundle.order.payment_status === 'paid' || bundle.order.payment_status === 'refunded') {
    return errorResponse(
      409,
      'ORDER_ALREADY_SETTLED',
      'Paid or refunded orders cannot be retried.'
    );
  }

  // Idempotent return if this exact retry attempt key already exists on this order
  const existingAttempt = bundle.attempts.find(
    (a) => a.idempotency_key === idempotencyCheck.data
  );
  if (existingAttempt) {
    return jsonResponse({
      order: serializeOrder(bundle.order, bundle.items, bundle.attempts),
      deduplicated: true,
      paymentRuntime: resolvePaymentRuntime(env),
    });
  }

  const maxAttempt = bundle.attempts.reduce(
    (max, item) => Math.max(max, item.attempt_number),
    0
  );
  const nextAttemptNumber = maxAttempt + 1;
  const origin = new URL(request.url).origin;
  const adapter = resolvePaymentAdapter(env);

  const sessionResult = await adapter.createCheckoutSession({
    orderId: bundle.order.id,
    userId: auth.session.user.id,
    attemptNumber: nextAttemptNumber,
    amountCents: bundle.order.subtotal_cents,
    currencyCode: bundle.order.currency_code,
    idempotencyKey: idempotencyCheck.data,
    items: bundle.items.map((item) => ({
      name: item.product_name_snapshot,
      unitPriceCents: item.unit_price_cents,
      quantity: item.quantity,
    })),
    returnUrl: `${origin}/shop/orders/${bundle.order.id}`,
    cancelUrl: `${origin}/shop/orders/${bundle.order.id}`,
  });

  const nowIso = new Date().toISOString();
  const attemptId = `pay_${crypto.randomUUID()}`;
  const attemptStatus =
    sessionResult.nextPaymentStatus === 'pending' ? 'pending' : 'unconfigured';

  await env.DB.batch([
    env.DB.prepare(
      `UPDATE orders
       SET status = ?1,
           payment_status = ?2,
           payment_provider = ?3,
           provider_checkout_id = ?4,
           failure_reason = NULL,
           canceled_at = NULL,
           updated_at = ?5
       WHERE id = ?6 AND payment_status NOT IN ('paid', 'refunded')`
    ).bind(
      sessionResult.nextStatus,
      sessionResult.nextPaymentStatus,
      sessionResult.provider,
      sessionResult.providerSessionId,
      nowIso,
      bundle.order.id
    ),
    env.DB.prepare(
      `INSERT INTO payment_attempts (
        id, order_id, provider, attempt_number, idempotency_key,
        provider_session_id, status, error_message, created_at, updated_at
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, NULL, ?8, ?8)`
    ).bind(
      attemptId,
      bundle.order.id,
      sessionResult.provider,
      nextAttemptNumber,
      idempotencyCheck.data,
      sessionResult.providerSessionId,
      attemptStatus,
      nowIso
    ),
  ]);

  const updated = await fetchOrderWithChildren(env.DB, bundle.order.id);
  return jsonResponse({
    order: serializeOrder(updated!.order, updated!.items, updated!.attempts),
    deduplicated: false,
    checkoutSession: sessionResult,
    paymentRuntime: resolvePaymentRuntime(env),
  });
}

export async function handleCancelOrder(
  request: Request,
  env: Env,
  orderId: string
): Promise<Response> {
  const auth = await requireAuth(request, env);
  if (!auth.ok) return auth.response;

  const bundle = await fetchOrderWithChildren(env.DB, orderId);
  if (!bundle) {
    return errorResponse(404, 'ORDER_NOT_FOUND', 'Order not found.');
  }
  if (bundle.order.user_id !== auth.session.user.id) {
    return errorResponse(403, 'FORBIDDEN', 'You do not own this order.');
  }

  if (bundle.order.payment_status === 'paid' || bundle.order.payment_status === 'refunded') {
    return errorResponse(
      409,
      'CANNOT_CANCEL_PAID',
      'Paid orders cannot be canceled via client checkout.'
    );
  }

  if (bundle.order.payment_status === 'canceled') {
    return jsonResponse({
      order: serializeOrder(bundle.order, bundle.items, bundle.attempts),
      paymentRuntime: resolvePaymentRuntime(env),
    });
  }

  const nowIso = new Date().toISOString();
  await env.DB.batch([
    env.DB.prepare(
      `UPDATE orders
       SET status = 'canceled',
           payment_status = 'canceled',
           canceled_at = ?1,
           updated_at = ?1
       WHERE id = ?2 AND payment_status NOT IN ('paid', 'refunded')`
    ).bind(nowIso, orderId),
    env.DB.prepare(
      `UPDATE payment_attempts
       SET status = 'canceled',
           updated_at = ?1
       WHERE id = (
         SELECT id FROM payment_attempts
         WHERE order_id = ?2
         ORDER BY attempt_number DESC
         LIMIT 1
       )`
    ).bind(nowIso, orderId),
  ]);

  const updated = await fetchOrderWithChildren(env.DB, orderId);
  return jsonResponse({
    order: serializeOrder(updated!.order, updated!.items, updated!.attempts),
    paymentRuntime: resolvePaymentRuntime(env),
  });
}
