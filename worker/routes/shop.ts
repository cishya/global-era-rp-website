import { errorResponse, jsonResponse } from '../lib/http';
import { resolvePaymentRuntime } from '../payments/adapter';
import type { ProductRow } from '../types';

const ALLOWED_CATEGORIES = new Set(['currency', 'vip', 'items', 'digital']);

export interface ApiShopProduct {
  id: string;
  slug: string;
  category: ProductRow['category'];
  name: string;
  shortDescription: string;
  fullDescription: string;
  samplePriceCents: number;
  samplePriceUsd: number;
  currencyUnit: string;
  isPlaceholder: true;
  geCoinsIncluded?: number;
  badgeLabel?: string;
  image: string;
  imageAlt: string;
  includes: string[];
  deliveryMethod: string;
  platforms: string;
  featured: boolean;
}

function safeParseIncludes(json: string): string[] {
  try {
    const parsed = JSON.parse(json);
    if (Array.isArray(parsed)) {
      return parsed.filter((x): x is string => typeof x === 'string');
    }
  } catch {
    // Ignore malformed json
  }
  return [];
}

export function mapProductRow(row: ProductRow): ApiShopProduct {
  return {
    id: row.id,
    slug: row.slug,
    category: row.category,
    name: row.name,
    shortDescription: row.short_description,
    fullDescription: row.full_description,
    samplePriceCents: row.sample_price_cents,
    samplePriceUsd: Number((row.sample_price_cents / 100).toFixed(2)),
    currencyUnit: `${row.currency_code} (Sample)`,
    isPlaceholder: true,
    geCoinsIncluded: row.ge_coins_included ?? undefined,
    badgeLabel: row.badge_label ?? undefined,
    image: row.image_url,
    imageAlt: row.image_alt,
    includes: safeParseIncludes(row.includes_json),
    deliveryMethod: row.delivery_method,
    platforms: row.platforms,
    featured: row.featured === 1,
  };
}

export async function handleListProducts(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const category = url.searchParams.get('category')?.trim().toLowerCase() ?? 'all';
  const queryText = url.searchParams.get('q')?.trim().toLowerCase() ?? '';
  const sort = url.searchParams.get('sort')?.trim().toLowerCase() ?? 'featured';
  const simulate = url.searchParams.get('simulate')?.trim().toLowerCase();

  if (simulate === 'error' && env.SANDBOX_MODE === 'true') {
    return errorResponse(503, 'SIMULATED_CATALOG_ERROR', 'Simulated catalog fetch failure.');
  }
  if (simulate === 'empty' && env.SANDBOX_MODE === 'true') {
    return jsonResponse({
      products: [],
      paymentRuntime: resolvePaymentRuntime(env),
      source: 'd1',
    });
  }

  const conditions: string[] = ['is_active = 1'];
  const bindings: unknown[] = [];

  if (category !== 'all') {
    if (!ALLOWED_CATEGORIES.has(category)) {
      return errorResponse(400, 'INVALID_CATEGORY', 'Unsupported product category.');
    }
    conditions.push(`category = ?${bindings.length + 1}`);
    bindings.push(category);
  }

  if (queryText.length > 0) {
    if (queryText.length > 80) {
      return errorResponse(400, 'INVALID_SEARCH', 'Search query is too long.');
    }
    const likePattern = `%${queryText}%`;
    const p1 = `?${bindings.length + 1}`;
    const p2 = `?${bindings.length + 2}`;
    conditions.push(
      `(lower(name) LIKE ${p1} OR lower(short_description) LIKE ${p2} OR lower(COALESCE(badge_label, '')) LIKE ${p2})`
    );
    bindings.push(likePattern, likePattern);
  }

  const orderClause =
    sort === 'price-asc'
      ? 'sample_price_cents ASC, sort_order ASC'
      : sort === 'price-desc'
      ? 'sample_price_cents DESC, sort_order ASC'
      : 'sort_order ASC, created_at ASC';

  const sql = `SELECT * FROM products WHERE ${conditions.join(' AND ')} ORDER BY ${orderClause}`;
  const stmt = bindings.length > 0 ? env.DB.prepare(sql).bind(...bindings) : env.DB.prepare(sql);
  const { results } = await stmt.all<ProductRow>();

  return jsonResponse({
    products: (results ?? []).map(mapProductRow),
    paymentRuntime: resolvePaymentRuntime(env),
    source: 'd1',
  });
}
