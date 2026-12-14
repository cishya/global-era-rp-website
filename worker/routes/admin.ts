import { syncQueueFromAdminOrderUpdate } from '../lib/deliveryQueue';
import { errorResponse, jsonResponse, readJsonBody } from '../lib/http';
import { enforceRateLimit } from '../lib/rateLimit';
import { recordAuditLog, requireStaffAccess } from '../lib/rbac';
import {
  buildOtpAuthUri,
  decryptTotpSecret,
  encryptTotpSecret,
  generateBase32Secret,
  generateRecoveryCodes,
  hashRecoveryCode,
  verifyTotpCode,
} from '../lib/totp';
import { validateEmail } from '../lib/validation';
import { mapProductRow } from './shop';
import type {
  DeliveryStatus,
  OrderItemRow,
  OrderRow,
  ProductRow,
  StaffRole,
} from '../types';

const PRODUCT_CATEGORIES = new Set(['currency', 'vip', 'items', 'digital']);
const DELIVERY_STATUSES = new Set<DeliveryStatus>([
  'pending',
  'queued',
  'delivered',
  'hold',
  'canceled',
]);
const STAFF_ROLES = new Set<StaffRole>([
  'owner',
  'admin',
  'catalog_manager',
  'support_agent',
  'content_editor',
]);
const ANNOUNCEMENT_SEVERITIES = new Set(['info', 'beta', 'maintenance']);
const ALLOWED_DEVBLOG_IDS = new Set([
  'police-hq',
  'teaching-hospital',
  'wale-autos',
  'briefing-hall',
  'hillside-villa',
  'airfield-hangars',
]);

function isSafeMediaOrLinkUrl(value: string, allowHash = false): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 300) return false;
  if (allowHash && trimmed.startsWith('#')) return true;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/* ============================================================================
 * MFA Management & Verification (/api/admin/mfa/*)
 * ============================================================================ */

export async function handleAdminMfaStatus(request: Request, env: Env): Promise<Response> {
  const access = await requireStaffAccess(request, env, 'admin:read', {
    allowPendingMfa: true,
  });
  if (!access.ok) return access.response;

  const row = await env.DB.prepare(
    `SELECT is_enabled, recovery_hashes_json, verified_at FROM user_mfa WHERE user_id = ?1 LIMIT 1`
  )
    .bind(access.session.user.id)
    .first<{
      is_enabled: number;
      recovery_hashes_json: string;
      verified_at: string | null;
    }>();

  let remainingRecoveryCodes = 0;
  if (row?.recovery_hashes_json) {
    try {
      const parsed = JSON.parse(row.recovery_hashes_json);
      if (Array.isArray(parsed)) remainingRecoveryCodes = parsed.length;
    } catch {
      remainingRecoveryCodes = 0;
    }
  }

  return jsonResponse({
    mfaEnabled: row?.is_enabled === 1,
    mfaVerified: access.session.mfaVerified,
    pendingSetup: row ? row.is_enabled === 0 : false,
    remainingRecoveryCodes,
    verifiedAt: row?.verified_at ?? null,
  });
}

export async function handleAdminMfaSetup(request: Request, env: Env): Promise<Response> {
  const access = await requireStaffAccess(request, env, 'admin:read', {
    allowPendingMfa: true,
  });
  if (!access.ok) return access.response;

  if (!env.SESSION_SECRET?.trim()) {
    return errorResponse(503, 'MFA_CONFIG_ERROR', 'SESSION_SECRET must be set to configure MFA.');
  }

  const existing = await env.DB.prepare(
    `SELECT is_enabled FROM user_mfa WHERE user_id = ?1 LIMIT 1`
  )
    .bind(access.session.user.id)
    .first<{ is_enabled: number }>();

  if (existing?.is_enabled === 1) {
    return errorResponse(
      409,
      'MFA_ALREADY_ENABLED',
      'MFA is already enabled. Disable MFA with a valid code before rotating.'
    );
  }

  const secret = generateBase32Secret(20);
  const encrypted = await encryptTotpSecret(secret, env.SESSION_SECRET);
  const recoveryCodes = generateRecoveryCodes(6);
  const recoveryHashes = await Promise.all(recoveryCodes.map((c) => hashRecoveryCode(c)));
  const nowIso = new Date().toISOString();

  await env.DB.prepare(
    `INSERT INTO user_mfa (user_id, totp_secret_encrypted, is_enabled, recovery_hashes_json, verified_at, created_at, updated_at)
     VALUES (?1, ?2, 0, ?3, NULL, ?4, ?4)
     ON CONFLICT(user_id) DO UPDATE SET
       totp_secret_encrypted = excluded.totp_secret_encrypted,
       is_enabled = 0,
       recovery_hashes_json = excluded.recovery_hashes_json,
       verified_at = NULL,
       updated_at = excluded.updated_at`
  )
    .bind(access.session.user.id, encrypted, JSON.stringify(recoveryHashes), nowIso)
    .run();

  return jsonResponse({
    secret,
    otpauthUri: buildOtpAuthUri(access.session.user.email, secret, 'Global Era RP Admin'),
    recoveryCodes,
  });
}

export async function handleAdminMfaEnable(request: Request, env: Env): Promise<Response> {
  const access = await requireStaffAccess(request, env, 'admin:read', {
    allowPendingMfa: true,
  });
  if (!access.ok) return access.response;

  const rate = await enforceRateLimit(
    env.DB,
    request,
    { scope: 'admin:mfa_verify', limit: 6, windowSeconds: 300 },
    access.session.user.id
  );
  if (!rate.allowed) return rate.response;

  const parsed = await readJsonBody<{ code?: unknown }>(request);
  if (!parsed.ok) return parsed.response;

  if (typeof parsed.data.code !== 'string') {
    return errorResponse(400, 'INVALID_CODE', 'Enter the 6-digit authenticator code.');
  }

  const row = await env.DB.prepare(
    `SELECT totp_secret_encrypted, is_enabled FROM user_mfa WHERE user_id = ?1 LIMIT 1`
  )
    .bind(access.session.user.id)
    .first<{ totp_secret_encrypted: string; is_enabled: number }>();

  if (!row) {
    return errorResponse(400, 'MFA_NOT_INITIALIZED', 'Start MFA setup first.');
  }

  const secret = await decryptTotpSecret(row.totp_secret_encrypted, env.SESSION_SECRET);
  if (!secret || !(await verifyTotpCode(secret, parsed.data.code, 1))) {
    return errorResponse(401, 'INVALID_MFA_CODE', 'Authenticator code is incorrect or expired.');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const nowIso = new Date().toISOString();

  await env.DB.batch([
    env.DB.prepare(
      `UPDATE user_mfa SET is_enabled = 1, verified_at = ?1, updated_at = ?1 WHERE user_id = ?2`
    ).bind(nowIso, access.session.user.id),
    env.DB.prepare(`UPDATE sessions SET mfa_verified_at = ?1 WHERE id = ?2`).bind(
      nowSec,
      access.session.sessionId
    ),
  ]);

  await recordAuditLog(
    env.DB,
    request,
    {
      id: access.session.user.id,
      username: access.session.user.username,
      staffRole: access.staffRole,
    },
    {
      action: 'mfa.enable',
      targetType: 'user_mfa',
      targetId: access.session.user.id,
      summary: 'Enabled TOTP multi-factor authentication on staff account',
    }
  );

  return jsonResponse({ mfaEnabled: true, mfaVerified: true });
}

export async function handleAdminMfaVerify(request: Request, env: Env): Promise<Response> {
  const access = await requireStaffAccess(request, env, 'admin:read', {
    allowPendingMfa: true,
  });
  if (!access.ok) return access.response;

  const rate = await enforceRateLimit(
    env.DB,
    request,
    { scope: 'admin:mfa_verify', limit: 6, windowSeconds: 300 },
    access.session.user.id
  );
  if (!rate.allowed) return rate.response;

  const parsed = await readJsonBody<{ code?: unknown }>(request);
  if (!parsed.ok) return parsed.response;

  if (typeof parsed.data.code !== 'string' || !parsed.data.code.trim()) {
    return errorResponse(400, 'INVALID_CODE', 'MFA verification code is required.');
  }

  const row = await env.DB.prepare(
    `SELECT totp_secret_encrypted, is_enabled, recovery_hashes_json FROM user_mfa WHERE user_id = ?1 LIMIT 1`
  )
    .bind(access.session.user.id)
    .first<{
      totp_secret_encrypted: string;
      is_enabled: number;
      recovery_hashes_json: string;
    }>();

  if (!row || row.is_enabled !== 1) {
    return errorResponse(400, 'MFA_NOT_ENABLED', 'MFA is not enabled for this staff account.');
  }

  const candidate = parsed.data.code.trim();
  let verified = false;
  let usedRecoveryHash: string | null = null;

  const secret = await decryptTotpSecret(row.totp_secret_encrypted, env.SESSION_SECRET);
  if (secret && (await verifyTotpCode(secret, candidate, 1))) {
    verified = true;
  } else {
    const candidateHash = await hashRecoveryCode(candidate);
    let hashes: string[] = [];
    try {
      const parsedHashes = JSON.parse(row.recovery_hashes_json);
      if (Array.isArray(parsedHashes)) {
        hashes = parsedHashes.filter((x): x is string => typeof x === 'string');
      }
    } catch {
      hashes = [];
    }
    if (hashes.includes(candidateHash)) {
      verified = true;
      usedRecoveryHash = candidateHash;
      const remaining = hashes.filter((h) => h !== candidateHash);
      await env.DB.prepare(
        `UPDATE user_mfa SET recovery_hashes_json = ?1, updated_at = ?2 WHERE user_id = ?3`
      )
        .bind(JSON.stringify(remaining), new Date().toISOString(), access.session.user.id)
        .run();
    }
  }

  if (!verified) {
    await recordAuditLog(
      env.DB,
      request,
      {
        id: access.session.user.id,
        username: access.session.user.username,
        staffRole: access.staffRole,
      },
      {
        action: 'mfa.verify_failed',
        targetType: 'session',
        targetId: access.session.sessionId,
        summary: 'Failed TOTP MFA challenge attempt',
      }
    );
    return errorResponse(401, 'INVALID_MFA_CODE', 'Invalid authenticator or recovery code.');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  await env.DB.prepare(`UPDATE sessions SET mfa_verified_at = ?1 WHERE id = ?2`)
    .bind(nowSec, access.session.sessionId)
    .run();

  await recordAuditLog(
    env.DB,
    request,
    {
      id: access.session.user.id,
      username: access.session.user.username,
      staffRole: access.staffRole,
    },
    {
      action: usedRecoveryHash ? 'mfa.verify_recovery' : 'mfa.verify',
      targetType: 'session',
      targetId: access.session.sessionId,
      summary: usedRecoveryHash
        ? 'Verified staff session via one-time MFA recovery code'
        : 'Verified staff session via 6-digit TOTP authenticator',
    }
  );

  return jsonResponse({ mfaVerified: true });
}

export async function handleAdminMfaDisable(request: Request, env: Env): Promise<Response> {
  const access = await requireStaffAccess(request, env, 'admin:read');
  if (!access.ok) return access.response;

  const parsed = await readJsonBody<{ code?: unknown }>(request);
  if (!parsed.ok) return parsed.response;

  if (typeof parsed.data.code !== 'string') {
    return errorResponse(400, 'INVALID_CODE', 'Current 6-digit authenticator code required.');
  }

  const row = await env.DB.prepare(
    `SELECT totp_secret_encrypted, is_enabled FROM user_mfa WHERE user_id = ?1 LIMIT 1`
  )
    .bind(access.session.user.id)
    .first<{ totp_secret_encrypted: string; is_enabled: number }>();

  if (!row || row.is_enabled !== 1) {
    return errorResponse(400, 'MFA_NOT_ENABLED', 'MFA is not enabled.');
  }

  const secret = await decryptTotpSecret(row.totp_secret_encrypted, env.SESSION_SECRET);
  if (!secret || !(await verifyTotpCode(secret, parsed.data.code, 1))) {
    return errorResponse(401, 'INVALID_MFA_CODE', 'Authenticator confirmation code invalid.');
  }

  await env.DB.prepare(`DELETE FROM user_mfa WHERE user_id = ?1`)
    .bind(access.session.user.id)
    .run();

  await recordAuditLog(
    env.DB,
    request,
    {
      id: access.session.user.id,
      username: access.session.user.username,
      staffRole: access.staffRole,
    },
    {
      action: 'mfa.disable',
      targetType: 'user_mfa',
      targetId: access.session.user.id,
      summary: 'Disabled TOTP multi-factor authentication after confirmation',
    }
  );

  return jsonResponse({ mfaEnabled: false });
}

/* ============================================================================
 * Dashboard Overview (/api/admin/overview)
 * ============================================================================ */

export async function handleAdminOverview(request: Request, env: Env): Promise<Response> {
  const access = await requireStaffAccess(request, env, 'admin:read');
  if (!access.ok) return access.response;

  const [
    productStats,
    orderStats,
    revenueStats,
    userCount,
    staffCount,
    announcementStats,
    recentOrdersRes,
    recentLogsRes,
  ] = await Promise.all([
    env.DB.prepare(
      `SELECT
         COUNT(*) AS total,
         SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) AS active_count
       FROM products`
    ).first<{ total: number; active_count: number | null }>(),
    env.DB.prepare(
      `SELECT
         COUNT(*) AS total,
         SUM(CASE WHEN payment_status = 'paid' THEN 1 ELSE 0 END) AS paid_count,
         SUM(CASE WHEN payment_status IN ('pending', 'unconfigured') THEN 1 ELSE 0 END) AS pending_count,
         SUM(CASE WHEN payment_status = 'failed' THEN 1 ELSE 0 END) AS failed_count,
         SUM(CASE WHEN delivery_status = 'delivered' THEN 1 ELSE 0 END) AS delivered_count
       FROM orders`
    ).first<{
      total: number;
      paid_count: number | null;
      pending_count: number | null;
      failed_count: number | null;
      delivered_count: number | null;
    }>(),
    env.DB.prepare(
      `SELECT
         COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN subtotal_cents ELSE 0 END), 0) AS paid_cents,
         COALESCE(SUM(subtotal_cents), 0) AS gross_cents
       FROM orders`
    ).first<{ paid_cents: number; gross_cents: number }>(),
    env.DB.prepare(`SELECT COUNT(*) AS count FROM users`).first<{ count: number }>(),
    env.DB.prepare(`SELECT COUNT(*) AS count FROM staff_assignments WHERE is_active = 1`).first<{
      count: number;
    }>(),
    env.DB.prepare(
      `SELECT
         COUNT(*) AS total,
         SUM(CASE WHEN is_published = 1 THEN 1 ELSE 0 END) AS published_count
       FROM site_announcements`
    ).first<{ total: number; published_count: number | null }>(),
    env.DB.prepare(
      `SELECT o.id, o.target_handle, o.subtotal_cents, o.payment_status, o.delivery_status, o.payment_provider, o.created_at, u.username
       FROM orders o
       LEFT JOIN users u ON u.id = o.user_id
       ORDER BY o.created_at DESC
       LIMIT 6`
    ).all<{
      id: string;
      target_handle: string;
      subtotal_cents: number;
      payment_status: string;
      delivery_status: string;
      payment_provider: string;
      created_at: string;
      username: string | null;
    }>(),
    env.DB.prepare(
      `SELECT id, actor_username, actor_role, action, target_type, target_id, summary, created_at
       FROM admin_audit_logs
       ORDER BY created_at DESC
       LIMIT 8`
    ).all<{
      id: string;
      actor_username: string;
      actor_role: string;
      action: string;
      target_type: string;
      target_id: string;
      summary: string;
      created_at: string;
    }>(),
  ]);

  return jsonResponse({
    stats: {
      totalProducts: productStats?.total ?? 0,
      activeProducts: productStats?.active_count ?? 0,
      totalOrders: orderStats?.total ?? 0,
      paidOrders: orderStats?.paid_count ?? 0,
      pendingOrders: orderStats?.pending_count ?? 0,
      failedOrders: orderStats?.failed_count ?? 0,
      deliveredOrders: orderStats?.delivered_count ?? 0,
      paidSalesCents: revenueStats?.paid_cents ?? 0,
      grossPipelineCents: revenueStats?.gross_cents ?? 0,
      registeredCitizens: userCount?.count ?? 0,
      activeStaff: staffCount?.count ?? 0,
      publishedAnnouncements: announcementStats?.published_count ?? 0,
    },
    recentOrders: recentOrdersRes.results ?? [],
    recentAuditLogs: recentLogsRes.results ?? [],
  });
}

/* ============================================================================
 * Shop Product Management (/api/admin/products*)
 * ============================================================================ */

export async function handleAdminListProducts(request: Request, env: Env): Promise<Response> {
  const access = await requireStaffAccess(request, env, 'admin:read');
  if (!access.ok) return access.response;

  const { results } = await env.DB.prepare(
    `SELECT * FROM products ORDER BY sort_order ASC, created_at ASC`
  ).all<ProductRow>();

  return jsonResponse({
    products: (results ?? []).map((row) => ({
      ...mapProductRow(row),
      isActive: row.is_active === 1,
      sortOrder: row.sort_order,
      updatedAt: row.updated_at,
    })),
  });
}

export async function handleAdminCreateProduct(request: Request, env: Env): Promise<Response> {
  const access = await requireStaffAccess(request, env, 'products:write');
  if (!access.ok) return access.response;

  const parsed = await readJsonBody<{
    slug?: unknown;
    category?: unknown;
    name?: unknown;
    shortDescription?: unknown;
    fullDescription?: unknown;
    samplePriceCents?: unknown;
    geCoinsIncluded?: unknown;
    badgeLabel?: unknown;
    imageUrl?: unknown;
    imageAlt?: unknown;
    includes?: unknown;
    deliveryMethod?: unknown;
    platforms?: unknown;
    featured?: unknown;
    isActive?: unknown;
    sortOrder?: unknown;
  }>(request);
  if (!parsed.ok) return parsed.response;

  const d = parsed.data;
  const name = typeof d.name === 'string' ? d.name.trim() : '';
  const slug =
    typeof d.slug === 'string'
      ? d.slug
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9-]+/g, '-')
          .replace(/^-|-$/g, '')
      : '';
  const category = typeof d.category === 'string' ? d.category.trim().toLowerCase() : '';
  const shortDesc = typeof d.shortDescription === 'string' ? d.shortDescription.trim() : '';
  const fullDesc =
    typeof d.fullDescription === 'string' && d.fullDescription.trim()
      ? d.fullDescription.trim()
      : shortDesc;
  const priceCents = Number(d.samplePriceCents);
  const imageUrl =
    typeof d.imageUrl === 'string' && d.imageUrl.trim()
      ? d.imageUrl.trim()
      : '/images/shop/ge-coin-starter.webp';

  if (name.length < 3 || name.length > 90) {
    return errorResponse(400, 'INVALID_NAME', 'Product name must be 3-90 characters.');
  }
  if (slug.length < 3 || slug.length > 80) {
    return errorResponse(400, 'INVALID_SLUG', 'Product slug must be 3-80 URL-safe characters.');
  }
  if (!PRODUCT_CATEGORIES.has(category)) {
    return errorResponse(400, 'INVALID_CATEGORY', 'Unsupported product category.');
  }
  if (shortDesc.length < 10 || shortDesc.length > 260) {
    return errorResponse(400, 'INVALID_DESC', 'Short description must be 10-260 characters.');
  }
  if (!Number.isInteger(priceCents) || priceCents < 0 || priceCents > 100_000_000) {
    return errorResponse(400, 'INVALID_PRICE', 'Sample price cents must be a non-negative integer.');
  }
  if (!isSafeMediaOrLinkUrl(imageUrl)) {
    return errorResponse(
      400,
      'INVALID_IMAGE_URL',
      'Image URL must be a relative site path or HTTPS URL.'
    );
  }

  const geCoins =
    d.geCoinsIncluded === null || d.geCoinsIncluded === undefined || d.geCoinsIncluded === ''
      ? null
      : Number(d.geCoinsIncluded);
  if (geCoins !== null && (!Number.isInteger(geCoins) || geCoins < 0)) {
    return errorResponse(400, 'INVALID_COINS', 'GE Coins included must be >= 0 or empty.');
  }

  const includes = Array.isArray(d.includes)
    ? d.includes.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, 10)
    : [];

  const sortOrder = Number.isInteger(Number(d.sortOrder)) ? Number(d.sortOrder) : 100;
  const id = `prd_${slug}_${crypto.randomUUID().slice(0, 6)}`;
  const nowIso = new Date().toISOString();

  try {
    await env.DB.prepare(
      `INSERT INTO products (
        id, slug, category, name, short_description, full_description,
        sample_price_cents, currency_code, is_placeholder, ge_coins_included,
        badge_label, image_url, image_alt, includes_json, delivery_method,
        platforms, featured, is_active, sort_order, created_at, updated_at
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'USD', 1, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?18)`
    )
      .bind(
        id,
        slug,
        category,
        name,
        shortDesc,
        fullDesc,
        priceCents,
        geCoins,
        typeof d.badgeLabel === 'string' && d.badgeLabel.trim() ? d.badgeLabel.trim().slice(0, 40) : 'PLACEHOLDER',
        imageUrl,
        typeof d.imageAlt === 'string' && d.imageAlt.trim() ? d.imageAlt.trim() : name,
        JSON.stringify(includes),
        typeof d.deliveryMethod === 'string' && d.deliveryMethod.trim()
          ? d.deliveryMethod.trim()
          : 'Account Credit (Post-Launch)',
        typeof d.platforms === 'string' && d.platforms.trim() ? d.platforms.trim() : 'Mobile / PC',
        d.featured ? 1 : 0,
        d.isActive === false ? 0 : 1,
        sortOrder,
        nowIso
      )
      .run();
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.toLowerCase().includes('unique')) {
      return errorResponse(409, 'SLUG_EXISTS', 'A product with that slug already exists.');
    }
    throw err;
  }

  await recordAuditLog(
    env.DB,
    request,
    {
      id: access.session.user.id,
      username: access.session.user.username,
      staffRole: access.staffRole,
    },
    {
      action: 'product.create',
      targetType: 'product',
      targetId: id,
      summary: `Created placeholder product '${name}' (${category})`,
      metadata: { slug, priceCents },
    }
  );

  const created = await env.DB.prepare(`SELECT * FROM products WHERE id = ?1 LIMIT 1`)
    .bind(id)
    .first<ProductRow>();

  return jsonResponse(
    {
      product: {
        ...mapProductRow(created!),
        isActive: created!.is_active === 1,
        sortOrder: created!.sort_order,
      },
    },
    201
  );
}

export async function handleAdminUpdateProduct(
  request: Request,
  env: Env,
  productId: string
): Promise<Response> {
  const access = await requireStaffAccess(request, env, 'products:write');
  if (!access.ok) return access.response;

  const existing = await env.DB.prepare(`SELECT * FROM products WHERE id = ?1 LIMIT 1`)
    .bind(productId)
    .first<ProductRow>();
  if (!existing) {
    return errorResponse(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
  }

  const parsed = await readJsonBody<Record<string, unknown>>(request);
  if (!parsed.ok) return parsed.response;

  const d = parsed.data;
  const nextName = typeof d.name === 'string' ? d.name.trim() : existing.name;
  const nextCategory =
    typeof d.category === 'string' ? d.category.trim().toLowerCase() : existing.category;
  const nextShortDesc =
    typeof d.shortDescription === 'string' ? d.shortDescription.trim() : existing.short_description;
  const nextFullDesc =
    typeof d.fullDescription === 'string' ? d.fullDescription.trim() : existing.full_description;
  const nextPriceCents =
    d.samplePriceCents !== undefined ? Number(d.samplePriceCents) : existing.sample_price_cents;
  const nextImageUrl =
    typeof d.imageUrl === 'string' && d.imageUrl.trim() ? d.imageUrl.trim() : existing.image_url;
  const nextSortOrder =
    d.sortOrder !== undefined ? Number(d.sortOrder) : existing.sort_order;
  const nextActive =
    d.isActive !== undefined ? (d.isActive ? 1 : 0) : existing.is_active;
  const nextFeatured =
    d.featured !== undefined ? (d.featured ? 1 : 0) : existing.featured;

  if (nextName.length < 3 || nextName.length > 90) {
    return errorResponse(400, 'INVALID_NAME', 'Product name must be 3-90 characters.');
  }
  if (!PRODUCT_CATEGORIES.has(nextCategory)) {
    return errorResponse(400, 'INVALID_CATEGORY', 'Invalid category.');
  }
  if (nextShortDesc.length < 10 || nextShortDesc.length > 260) {
    return errorResponse(400, 'INVALID_DESC', 'Short description must be 10-260 characters.');
  }
  if (nextFullDesc.length < 10 || nextFullDesc.length > 2000) {
    return errorResponse(400, 'INVALID_FULL_DESC', 'Full description must be 10-2000 characters.');
  }
  if (!Number.isInteger(nextPriceCents) || nextPriceCents < 0 || nextPriceCents > 100_000_000) {
    return errorResponse(400, 'INVALID_PRICE', 'Invalid price in cents.');
  }
  if (!Number.isInteger(nextSortOrder)) {
    return errorResponse(400, 'INVALID_SORT_ORDER', 'Sort order must be an integer.');
  }
  if (!isSafeMediaOrLinkUrl(nextImageUrl)) {
    return errorResponse(400, 'INVALID_IMAGE_URL', 'Unsafe image URL rejected.');
  }

  let nextIncludesJson = existing.includes_json;
  if (d.includes !== undefined) {
    if (!Array.isArray(d.includes)) {
      return errorResponse(400, 'INVALID_INCLUDES', 'Includes must be an array of strings.');
    }
    nextIncludesJson = JSON.stringify(
      d.includes
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        .slice(0, 10)
    );
  }

  let nextGeCoins = existing.ge_coins_included;
  if (d.geCoinsIncluded !== undefined) {
    if (d.geCoinsIncluded === null || d.geCoinsIncluded === '') {
      nextGeCoins = null;
    } else {
      const val = Number(d.geCoinsIncluded);
      if (!Number.isInteger(val) || val < 0) {
        return errorResponse(400, 'INVALID_COINS', 'GE Coins must be >= 0.');
      }
      nextGeCoins = val;
    }
  }

  const nextBadgeLabel =
    d.badgeLabel !== undefined
      ? typeof d.badgeLabel === 'string' && d.badgeLabel.trim()
        ? d.badgeLabel.trim().slice(0, 40)
        : null
      : existing.badge_label;

  const nowIso = new Date().toISOString();

  await env.DB.prepare(
    `UPDATE products
     SET category = ?1,
         name = ?2,
         short_description = ?3,
         full_description = ?4,
         sample_price_cents = ?5,
         ge_coins_included = ?6,
         badge_label = ?7,
         image_url = ?8,
         includes_json = ?9,
         featured = ?10,
         is_active = ?11,
         sort_order = ?12,
         updated_at = ?13
     WHERE id = ?14`
  )
    .bind(
      nextCategory,
      nextName,
      nextShortDesc,
      nextFullDesc,
      nextPriceCents,
      nextGeCoins,
      nextBadgeLabel,
      nextImageUrl,
      nextIncludesJson,
      nextFeatured,
      nextActive,
      nextSortOrder,
      nowIso,
      productId
    )
    .run();

  await recordAuditLog(
    env.DB,
    request,
    {
      id: access.session.user.id,
      username: access.session.user.username,
      staffRole: access.staffRole,
    },
    {
      action:
        existing.is_active !== nextActive
          ? nextActive === 1
            ? 'product.enable'
            : 'product.disable'
          : 'product.update',
      targetType: 'product',
      targetId: productId,
      summary: `Updated product '${nextName}' (active=${nextActive}, priceCents=${nextPriceCents})`,
    }
  );

  const updated = await env.DB.prepare(`SELECT * FROM products WHERE id = ?1 LIMIT 1`)
    .bind(productId)
    .first<ProductRow>();

  return jsonResponse({
    product: {
      ...mapProductRow(updated!),
      isActive: updated!.is_active === 1,
      sortOrder: updated!.sort_order,
    },
  });
}

export async function handleAdminDisableOrDeleteProduct(
  request: Request,
  env: Env,
  productId: string
): Promise<Response> {
  const access = await requireStaffAccess(request, env, 'products:write');
  if (!access.ok) return access.response;

  const existing = await env.DB.prepare(`SELECT * FROM products WHERE id = ?1 LIMIT 1`)
    .bind(productId)
    .first<ProductRow>();
  if (!existing) {
    return errorResponse(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
  }

  const orderRefs = await env.DB.prepare(
    `SELECT COUNT(*) AS count FROM order_items WHERE product_id = ?1`
  )
    .bind(productId)
    .first<{ count: number }>();

  const hasOrders = (orderRefs?.count ?? 0) > 0;
  const nowIso = new Date().toISOString();

  // Soft-archive if linked to historical orders (non-destructive!)
  if (hasOrders) {
    await env.DB.prepare(
      `UPDATE products SET is_active = 0, updated_at = ?1 WHERE id = ?2`
    )
      .bind(nowIso, productId)
      .run();
  } else {
    await env.DB.prepare(
      `UPDATE products SET is_active = 0, updated_at = ?1 WHERE id = ?2`
    )
      .bind(nowIso, productId)
      .run();
  }

  await recordAuditLog(
    env.DB,
    request,
    {
      id: access.session.user.id,
      username: access.session.user.username,
      staffRole: access.staffRole,
    },
    {
      action: 'product.disable',
      targetType: 'product',
      targetId: productId,
      summary: `Disabled storefront visibility for '${existing.name}'`,
      metadata: { archivedSafely: true, linkedOrderItems: orderRefs?.count ?? 0 },
    }
  );

  return jsonResponse({ ok: true, id: productId, isActive: false });
}

/* ============================================================================
 * Order & Delivery Management (/api/admin/orders*)
 * ============================================================================ */

export async function handleAdminListOrders(request: Request, env: Env): Promise<Response> {
  const access = await requireStaffAccess(request, env, 'orders:read');
  if (!access.ok) return access.response;

  const url = new URL(request.url);
  const paymentFilter = url.searchParams.get('paymentStatus')?.trim().toLowerCase() ?? 'all';

  const whereClause =
    paymentFilter !== 'all'
      ? `WHERE o.payment_status = ?1`
      : '';

  const sql = `
    SELECT o.*, u.username AS buyer_username, u.email AS buyer_email
    FROM orders o
    LEFT JOIN users u ON u.id = o.user_id
    ${whereClause}
    ORDER BY o.created_at DESC
    LIMIT 100
  `;

  const ordersRes =
    whereClause
      ? await env.DB.prepare(sql).bind(paymentFilter).all<
          OrderRow & { buyer_username: string | null; buyer_email: string | null }
        >()
      : await env.DB.prepare(sql).all<
          OrderRow & { buyer_username: string | null; buyer_email: string | null }
        >();

  const rows = ordersRes.results ?? [];
  if (rows.length === 0) {
    return jsonResponse({ orders: [] });
  }

  const placeholders = rows.map((_, i) => `?${i + 1}`).join(', ');
  const itemsRes = await env.DB.prepare(
    `SELECT * FROM order_items WHERE order_id IN (${placeholders})`
  )
    .bind(...rows.map((r) => r.id))
    .all<OrderItemRow>();

  const itemMap = new Map<string, OrderItemRow[]>();
  for (const item of itemsRes.results ?? []) {
    const list = itemMap.get(item.order_id) ?? [];
    list.push(item);
    itemMap.set(item.order_id, list);
  }

  return jsonResponse({
    orders: rows.map((row) => ({
      id: row.id,
      buyerUsername: row.buyer_username ?? 'unknown',
      buyerEmail: row.buyer_email ?? 'unknown',
      status: row.status,
      paymentStatus: row.payment_status,
      paymentProvider: row.payment_provider,
      deliveryStatus: row.delivery_status ?? 'pending',
      deliveryNote: row.delivery_note ?? null,
      deliveredAt: row.delivered_at ?? null,
      subtotalCents: row.subtotal_cents,
      totalGeCoins: row.total_ge_coins,
      targetHandle: row.target_handle,
      externalPlayerIdSnapshot: row.external_player_id_snapshot,
      providerCheckoutId: row.provider_checkout_id,
      failureReason: row.failure_reason,
      isDemo: row.is_demo === 1,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      paidAt: row.paid_at,
      canceledAt: row.canceled_at,
      items: (itemMap.get(row.id) ?? []).map((i) => ({
        id: i.id,
        productName: i.product_name_snapshot,
        quantity: i.quantity,
        lineTotalCents: i.line_total_cents,
      })),
    })),
  });
}

export async function handleAdminUpdateOrderDelivery(
  request: Request,
  env: Env,
  orderId: string
): Promise<Response> {
  const access = await requireStaffAccess(request, env, 'orders:fulfill');
  if (!access.ok) return access.response;

  const existing = await env.DB.prepare(`SELECT * FROM orders WHERE id = ?1 LIMIT 1`)
    .bind(orderId)
    .first<OrderRow>();
  if (!existing) {
    return errorResponse(404, 'ORDER_NOT_FOUND', 'Order not found.');
  }

  const parsed = await readJsonBody<{
    deliveryStatus?: unknown;
    deliveryNote?: unknown;
  }>(request);
  if (!parsed.ok) return parsed.response;

  const nextDelivery =
    typeof parsed.data.deliveryStatus === 'string'
      ? (parsed.data.deliveryStatus.trim().toLowerCase() as DeliveryStatus)
      : existing.delivery_status;

  if (!DELIVERY_STATUSES.has(nextDelivery)) {
    return errorResponse(400, 'INVALID_DELIVERY_STATUS', 'Unsupported delivery status.');
  }
  if (nextDelivery === 'delivered' && existing.payment_status !== 'paid') {
    return errorResponse(
      409,
      'CANNOT_DELIVER_UNPAID',
      'Only webhook-verified paid orders can be marked as delivered.'
    );
  }
  if (
    existing.payment_status === 'canceled' &&
    (nextDelivery === 'delivered' || nextDelivery === 'queued')
  ) {
    return errorResponse(
      409,
      'ORDER_CANCELED',
      'Canceled orders cannot be queued or delivered.'
    );
  }

  const nextNote =
    parsed.data.deliveryNote !== undefined
      ? typeof parsed.data.deliveryNote === 'string'
        ? parsed.data.deliveryNote.trim().slice(0, 240) || null
        : null
      : existing.delivery_note;

  const nowIso = new Date().toISOString();
  const nextDeliveredAt =
    nextDelivery === 'delivered'
      ? existing.delivered_at ?? nowIso
      : nextDelivery === 'pending'
      ? null
      : existing.delivered_at;

  await env.DB.prepare(
    `UPDATE orders
     SET delivery_status = ?1,
         delivery_note = ?2,
         delivered_at = ?3,
         updated_at = ?4
     WHERE id = ?5`
  )
    .bind(nextDelivery, nextNote, nextDeliveredAt, nowIso, orderId)
    .run();

  await syncQueueFromAdminOrderUpdate(
    env.DB,
    orderId,
    nextDelivery,
    access.session.user.username,
    nextNote
  );

  await recordAuditLog(
    env.DB,
    request,
    {
      id: access.session.user.id,
      username: access.session.user.username,
      staffRole: access.staffRole,
    },
    {
      action: 'order.delivery_update',
      targetType: 'order',
      targetId: orderId,
      summary: `Updated delivery status to '${nextDelivery}'`,
      metadata: {
        previousDelivery: existing.delivery_status,
        nextDelivery,
        paymentStatus: existing.payment_status,
      },
    }
  );

  return jsonResponse({
    ok: true,
    orderId,
    deliveryStatus: nextDelivery,
    deliveryNote: nextNote,
    deliveredAt: nextDeliveredAt,
  });
}

/* ============================================================================
 * Website Content Management (/api/admin/content*)
 * ============================================================================ */

export async function handleAdminGetContent(request: Request, env: Env): Promise<Response> {
  const access = await requireStaffAccess(request, env, 'admin:read');
  if (!access.ok) return access.response;

  const [announcementsRes, overridesRes, devBlogRes] = await Promise.all([
    env.DB.prepare(`SELECT * FROM site_announcements ORDER BY updated_at DESC`).all<{
      id: string;
      title: string;
      message: string;
      badge_label: string;
      cta_label: string | null;
      cta_href: string | null;
      severity: string;
      is_published: number;
      updated_at: string;
    }>(),
    env.DB.prepare(`SELECT * FROM site_cms_overrides ORDER BY section ASC, key ASC`).all<{
      key: string;
      section: string;
      label: string;
      value_text: string;
      is_enabled: number;
      updated_at: string;
    }>(),
    env.DB.prepare(`SELECT * FROM devblog_overrides ORDER BY id ASC`).all<{
      id: string;
      tag: string | null;
      title: string | null;
      caption: string | null;
      is_enabled: number;
      updated_at: string;
    }>(),
  ]);

  return jsonResponse({
    announcements: (announcementsRes.results ?? []).map((a) => ({
      id: a.id,
      title: a.title,
      message: a.message,
      badgeLabel: a.badge_label,
      ctaLabel: a.cta_label,
      ctaHref: a.cta_href,
      severity: a.severity,
      isPublished: a.is_published === 1,
      updatedAt: a.updated_at,
    })),
    overrides: (overridesRes.results ?? []).map((o) => ({
      key: o.key,
      section: o.section,
      label: o.label,
      valueText: o.value_text,
      isEnabled: o.is_enabled === 1,
      updatedAt: o.updated_at,
    })),
    devBlogOverrides: (devBlogRes.results ?? []).map((d) => ({
      id: d.id,
      tag: d.tag,
      title: d.title,
      caption: d.caption,
      isEnabled: d.is_enabled === 1,
      updatedAt: d.updated_at,
    })),
  });
}

export async function handleAdminSaveAnnouncement(
  request: Request,
  env: Env,
  announcementId?: string
): Promise<Response> {
  const access = await requireStaffAccess(request, env, 'content:write');
  if (!access.ok) return access.response;

  const parsed = await readJsonBody<{
    title?: unknown;
    message?: unknown;
    badgeLabel?: unknown;
    ctaLabel?: unknown;
    ctaHref?: unknown;
    severity?: unknown;
    isPublished?: unknown;
  }>(request);
  if (!parsed.ok) return parsed.response;

  const title = typeof parsed.data.title === 'string' ? parsed.data.title.trim() : '';
  const message = typeof parsed.data.message === 'string' ? parsed.data.message.trim() : '';
  const badgeLabel =
    typeof parsed.data.badgeLabel === 'string' && parsed.data.badgeLabel.trim()
      ? parsed.data.badgeLabel.trim().slice(0, 32)
      : 'STUDIO NEWS';
  const severity =
    typeof parsed.data.severity === 'string' ? parsed.data.severity.trim().toLowerCase() : 'beta';
  const isPublished = parsed.data.isPublished ? 1 : 0;

  if (title.length < 3 || title.length > 90) {
    return errorResponse(400, 'INVALID_TITLE', 'Announcement title must be 3-90 characters.');
  }
  if (message.length < 5 || message.length > 280) {
    return errorResponse(400, 'INVALID_MESSAGE', 'Announcement message must be 5-280 characters.');
  }
  if (!ANNOUNCEMENT_SEVERITIES.has(severity)) {
    return errorResponse(400, 'INVALID_SEVERITY', 'Invalid severity level.');
  }

  let ctaLabel: string | null = null;
  let ctaHref: string | null = null;
  if (typeof parsed.data.ctaLabel === 'string' && parsed.data.ctaLabel.trim()) {
    ctaLabel = parsed.data.ctaLabel.trim().slice(0, 40);
    const rawHref = typeof parsed.data.ctaHref === 'string' ? parsed.data.ctaHref.trim() : '';
    if (!rawHref || !isSafeMediaOrLinkUrl(rawHref, true)) {
      return errorResponse(400, 'INVALID_CTA_HREF', 'CTA link must be a valid section hash (#...), site path (/...), or HTTPS URL.');
    }
    ctaHref = rawHref;
  }

  const targetId = announcementId || `ann_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  const nowIso = new Date().toISOString();

  await env.DB.prepare(
    `INSERT INTO site_announcements (
      id, title, message, badge_label, cta_label, cta_href, severity, is_published, updated_by, created_at, updated_at
    ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?10)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      message = excluded.message,
      badge_label = excluded.badge_label,
      cta_label = excluded.cta_label,
      cta_href = excluded.cta_href,
      severity = excluded.severity,
      is_published = excluded.is_published,
      updated_by = excluded.updated_by,
      updated_at = excluded.updated_at`
  )
    .bind(
      targetId,
      title,
      message,
      badgeLabel,
      ctaLabel,
      ctaHref,
      severity,
      isPublished,
      access.session.user.id,
      nowIso
    )
    .run();

  await recordAuditLog(
    env.DB,
    request,
    {
      id: access.session.user.id,
      username: access.session.user.username,
      staffRole: access.staffRole,
    },
    {
      action: announcementId ? 'content.announcement_update' : 'content.announcement_create',
      targetType: 'announcement',
      targetId,
      summary: `${isPublished ? 'Published' : 'Saved draft'} announcement '${title}'`,
    }
  );

  return jsonResponse({
    announcement: {
      id: targetId,
      title,
      message,
      badgeLabel,
      ctaLabel,
      ctaHref,
      severity,
      isPublished: isPublished === 1,
      updatedAt: nowIso,
    },
  });
}

export async function handleAdminDeleteAnnouncement(
  request: Request,
  env: Env,
  announcementId: string
): Promise<Response> {
  const access = await requireStaffAccess(request, env, 'content:write');
  if (!access.ok) return access.response;

  await env.DB.prepare(`DELETE FROM site_announcements WHERE id = ?1`)
    .bind(announcementId)
    .run();

  await recordAuditLog(
    env.DB,
    request,
    {
      id: access.session.user.id,
      username: access.session.user.username,
      staffRole: access.staffRole,
    },
    {
      action: 'content.announcement_delete',
      targetType: 'announcement',
      targetId: announcementId,
      summary: `Removed website announcement '${announcementId}'`,
    }
  );

  return jsonResponse({ ok: true });
}

export async function handleAdminUpdateCmsOverride(
  request: Request,
  env: Env,
  key: string
): Promise<Response> {
  const access = await requireStaffAccess(request, env, 'content:write');
  if (!access.ok) return access.response;

  const existing = await env.DB.prepare(
    `SELECT key, section, label FROM site_cms_overrides WHERE key = ?1 LIMIT 1`
  )
    .bind(key)
    .first<{ key: string; section: string; label: string }>();
  if (!existing) {
    return errorResponse(404, 'CMS_KEY_NOT_FOUND', 'Unsupported CMS override key.');
  }

  const parsed = await readJsonBody<{ valueText?: unknown; isEnabled?: unknown }>(request);
  if (!parsed.ok) return parsed.response;

  const valueText =
    typeof parsed.data.valueText === 'string' ? parsed.data.valueText.trim() : '';
  if (valueText.length < 2 || valueText.length > 180) {
    return errorResponse(400, 'INVALID_VALUE', 'Override text must be 2-180 characters.');
  }

  const isEnabled = parsed.data.isEnabled ? 1 : 0;
  const nowIso = new Date().toISOString();

  await env.DB.prepare(
    `UPDATE site_cms_overrides
     SET value_text = ?1, is_enabled = ?2, updated_by = ?3, updated_at = ?4
     WHERE key = ?5`
  )
    .bind(valueText, isEnabled, access.session.user.id, nowIso, key)
    .run();

  await recordAuditLog(
    env.DB,
    request,
    {
      id: access.session.user.id,
      username: access.session.user.username,
      staffRole: access.staffRole,
    },
    {
      action: 'content.override_update',
      targetType: 'cms_override',
      targetId: key,
      summary: `Updated '${key}' (enabled=${isEnabled === 1})`,
    }
  );

  return jsonResponse({
    override: {
      key,
      section: existing.section,
      label: existing.label,
      valueText,
      isEnabled: isEnabled === 1,
      updatedAt: nowIso,
    },
  });
}

export async function handleAdminSaveDevBlogOverride(
  request: Request,
  env: Env,
  itemId: string
): Promise<Response> {
  const access = await requireStaffAccess(request, env, 'content:write');
  if (!access.ok) return access.response;

  if (!ALLOWED_DEVBLOG_IDS.has(itemId)) {
    return errorResponse(404, 'NEWS_ITEM_NOT_FOUND', 'Unsupported Dev Blog news identifier.');
  }

  const parsed = await readJsonBody<{
    tag?: unknown;
    title?: unknown;
    caption?: unknown;
    isEnabled?: unknown;
  }>(request);
  if (!parsed.ok) return parsed.response;

  const tag =
    typeof parsed.data.tag === 'string' && parsed.data.tag.trim()
      ? parsed.data.tag.trim().slice(0, 40)
      : null;
  const title =
    typeof parsed.data.title === 'string' && parsed.data.title.trim()
      ? parsed.data.title.trim()
      : null;
  const caption =
    typeof parsed.data.caption === 'string' && parsed.data.caption.trim()
      ? parsed.data.caption.trim()
      : null;

  if (title && (title.length < 3 || title.length > 90)) {
    return errorResponse(400, 'INVALID_TITLE', 'News title must be 3-90 characters.');
  }
  if (caption && (caption.length < 10 || caption.length > 320)) {
    return errorResponse(400, 'INVALID_CAPTION', 'News caption must be 10-320 characters.');
  }

  const isEnabled = parsed.data.isEnabled ? 1 : 0;
  const nowIso = new Date().toISOString();

  await env.DB.prepare(
    `INSERT INTO devblog_overrides (id, tag, title, caption, is_enabled, updated_by, updated_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
     ON CONFLICT(id) DO UPDATE SET
       tag = excluded.tag,
       title = excluded.title,
       caption = excluded.caption,
       is_enabled = excluded.is_enabled,
       updated_by = excluded.updated_by,
       updated_at = excluded.updated_at`
  )
    .bind(itemId, tag, title, caption, isEnabled, access.session.user.id, nowIso)
    .run();

  await recordAuditLog(
    env.DB,
    request,
    {
      id: access.session.user.id,
      username: access.session.user.username,
      staffRole: access.staffRole,
    },
    {
      action: 'content.devblog_update',
      targetType: 'devblog_news',
      targetId: itemId,
      summary: `Updated Dev Blog news '${itemId}' (enabled=${isEnabled === 1})`,
    }
  );

  return jsonResponse({
    devBlogOverride: {
      id: itemId,
      tag,
      title,
      caption,
      isEnabled: isEnabled === 1,
      updatedAt: nowIso,
    },
  });
}

export async function handleAdminDeleteDevBlogOverride(
  request: Request,
  env: Env,
  itemId: string
): Promise<Response> {
  const access = await requireStaffAccess(request, env, 'content:write');
  if (!access.ok) return access.response;

  await env.DB.prepare(`DELETE FROM devblog_overrides WHERE id = ?1`).bind(itemId).run();

  await recordAuditLog(
    env.DB,
    request,
    {
      id: access.session.user.id,
      username: access.session.user.username,
      staffRole: access.staffRole,
    },
    {
      action: 'content.devblog_revert',
      targetType: 'devblog_news',
      targetId: itemId,
      summary: `Reverted Dev Blog news '${itemId}' back to default localized copy`,
    }
  );

  return jsonResponse({ ok: true });
}

/* ============================================================================
 * Staff Role-Based Account Management (/api/admin/staff*)
 * ============================================================================ */

export async function handleAdminListStaff(request: Request, env: Env): Promise<Response> {
  // Strictly requires staff:manage (owner only) so unauthorized staff cannot enumerate/modify roles
  const access = await requireStaffAccess(request, env, 'staff:manage');
  if (!access.ok) return access.response;

  const { results } = await env.DB.prepare(
    `SELECT
       sa.user_id,
       sa.staff_role,
       sa.is_active,
       sa.created_at,
       sa.updated_at,
       u.username,
       u.email,
       um.is_enabled AS mfa_enabled
     FROM staff_assignments sa
     INNER JOIN users u ON u.id = sa.user_id
     LEFT JOIN user_mfa um ON um.user_id = sa.user_id
     ORDER BY sa.is_active DESC, sa.staff_role ASC, u.username ASC`
  ).all<{
    user_id: string;
    staff_role: StaffRole;
    is_active: number;
    created_at: string;
    updated_at: string;
    username: string;
    email: string;
    mfa_enabled: number | null;
  }>();

  return jsonResponse({
    staff: (results ?? []).map((row) => ({
      userId: row.user_id,
      username: row.username,
      email: row.email,
      staffRole: row.staff_role,
      isActive: row.is_active === 1,
      mfaEnabled: row.mfa_enabled === 1,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    })),
  });
}

export async function handleAdminAssignStaff(request: Request, env: Env): Promise<Response> {
  const access = await requireStaffAccess(request, env, 'staff:manage');
  if (!access.ok) return access.response;

  const parsed = await readJsonBody<{ email?: unknown; staffRole?: unknown }>(request);
  if (!parsed.ok) return parsed.response;

  const emailCheck = validateEmail(parsed.data.email);
  if (!emailCheck.ok) return errorResponse(400, 'INVALID_EMAIL', emailCheck.error);

  const staffRole =
    typeof parsed.data.staffRole === 'string'
      ? (parsed.data.staffRole.trim().toLowerCase() as StaffRole)
      : null;
  if (!staffRole || !STAFF_ROLES.has(staffRole)) {
    return errorResponse(400, 'INVALID_STAFF_ROLE', 'Unsupported staff role.');
  }

  const targetUser = await env.DB.prepare(
    `SELECT id, username, email FROM users WHERE lower(email) = ?1 LIMIT 1`
  )
    .bind(emailCheck.data)
    .first<{ id: string; username: string; email: string }>();

  if (!targetUser) {
    return errorResponse(
      404,
      'USER_NOT_FOUND',
      'No Citizen account exists with that email address yet.'
    );
  }

  const targetExisting = await env.DB.prepare(
    `SELECT staff_role, is_active FROM staff_assignments WHERE user_id = ?1 LIMIT 1`
  )
    .bind(targetUser.id)
    .first<{ staff_role: StaffRole; is_active: number }>();

  if (
    targetExisting?.staff_role === 'owner' &&
    targetExisting.is_active === 1 &&
    staffRole !== 'owner'
  ) {
    const ownerCount = await env.DB.prepare(
      `SELECT COUNT(*) AS count FROM staff_assignments WHERE staff_role = 'owner' AND is_active = 1`
    ).first<{ count: number }>();
    if ((ownerCount?.count ?? 0) <= 1) {
      return errorResponse(
        409,
        'LAST_OWNER_PROTECTED',
        'Cannot demote the last remaining active Owner account.'
      );
    }
  }

  const nowIso = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO staff_assignments (user_id, staff_role, is_active, assigned_by, created_at, updated_at)
     VALUES (?1, ?2, 1, ?3, ?4, ?4)
     ON CONFLICT(user_id) DO UPDATE SET
       staff_role = excluded.staff_role,
       is_active = 1,
       assigned_by = excluded.assigned_by,
       updated_at = excluded.updated_at`
  )
    .bind(targetUser.id, staffRole, access.session.user.id, nowIso)
    .run();

  await recordAuditLog(
    env.DB,
    request,
    {
      id: access.session.user.id,
      username: access.session.user.username,
      staffRole: access.staffRole,
    },
    {
      action: 'staff.assign',
      targetType: 'staff',
      targetId: targetUser.id,
      summary: `Assigned role '${staffRole}' to @${targetUser.username} (${targetUser.email})`,
    }
  );

  return jsonResponse({
    staffMember: {
      userId: targetUser.id,
      username: targetUser.username,
      email: targetUser.email,
      staffRole,
      isActive: true,
    },
  });
}

export async function handleAdminRevokeStaff(
  request: Request,
  env: Env,
  targetUserId: string
): Promise<Response> {
  const access = await requireStaffAccess(request, env, 'staff:manage');
  if (!access.ok) return access.response;

  const target = await env.DB.prepare(
    `SELECT sa.user_id, sa.staff_role, sa.is_active, u.username
     FROM staff_assignments sa
     INNER JOIN users u ON u.id = sa.user_id
     WHERE sa.user_id = ?1 LIMIT 1`
  )
    .bind(targetUserId)
    .first<{
      user_id: string;
      staff_role: StaffRole;
      is_active: number;
      username: string;
    }>();

  if (!target) {
    return errorResponse(404, 'STAFF_NOT_FOUND', 'Staff assignment not found.');
  }

  // Prevent locking out the last active owner cleanly
  if (target.staff_role === 'owner' && target.is_active === 1) {
    const ownerCount = await env.DB.prepare(
      `SELECT COUNT(*) AS count FROM staff_assignments WHERE staff_role = 'owner' AND is_active = 1`
    ).first<{ count: number }>();
    if ((ownerCount?.count ?? 0) <= 1) {
      return errorResponse(
        409,
        'LAST_OWNER_PROTECTED',
        'Cannot revoke the last remaining active Owner account.'
      );
    }
  }

  const nowIso = new Date().toISOString();
  await env.DB.prepare(
    `UPDATE staff_assignments SET is_active = 0, assigned_by = ?1, updated_at = ?2 WHERE user_id = ?3`
  )
    .bind(access.session.user.id, nowIso, targetUserId)
    .run();

  await recordAuditLog(
    env.DB,
    request,
    {
      id: access.session.user.id,
      username: access.session.user.username,
      staffRole: access.staffRole,
    },
    {
      action: 'staff.revoke',
      targetType: 'staff',
      targetId: targetUserId,
      summary: `Revoked staff access for @${target.username} (previous role: ${target.staff_role})`,
    }
  );

  return jsonResponse({ ok: true, userId: targetUserId, isActive: false });
}

/* ============================================================================
 * Audit Logs (/api/admin/audit-logs)
 * ============================================================================ */

export async function handleAdminAuditLogs(request: Request, env: Env): Promise<Response> {
  const access = await requireStaffAccess(request, env, 'audit:read');
  if (!access.ok) return access.response;

  const { results } = await env.DB.prepare(
    `SELECT * FROM admin_audit_logs ORDER BY created_at DESC LIMIT 120`
  ).all<{
    id: string;
    actor_user_id: string;
    actor_username: string;
    actor_role: string;
    action: string;
    target_type: string;
    target_id: string;
    summary: string;
    metadata_json: string;
    ip_address: string | null;
    created_at: string;
  }>();

  return jsonResponse({
    logs: (results ?? []).map((row) => ({
      id: row.id,
      actorUserId: row.actor_user_id,
      actorUsername: row.actor_username,
      actorRole: row.actor_role,
      action: row.action,
      targetType: row.target_type,
      targetId: row.target_id,
      summary: row.summary,
      ipAddress: row.ip_address,
      createdAt: row.created_at,
    })),
  });
}
