import type { ShopCategoryId } from '../i18n/shopTranslations';
import type { ApiPaymentRuntime } from '../lib/api';

export type ShopProductCategory = Exclude<ShopCategoryId, 'all'>;
export type CatalogStateMode = 'ready' | 'loading' | 'empty' | 'error';

export interface ShopProduct {
  id: string;
  slug: string;
  category: ShopProductCategory;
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

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface ShopCatalogResponse {
  products: ShopProduct[];
  paymentRuntime: ApiPaymentRuntime;
  source: string;
}

export const GE_COIN_ASSETS = {
  cutoutWebp: '/images/shop/ge-coin.webp',
  cutoutPng: '/images/shop/ge-coin.png',
  iconWebp: '/images/shop/ge-coin-sm.webp',
} as const;

export function formatSampleUsd(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export function formatCentsUsd(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export async function fetchShopCatalog(
  simulateMode: CatalogStateMode = 'ready'
): Promise<ShopCatalogResponse> {
  if (simulateMode === 'error') {
    throw new Error('Catalog service preview error (simulated state).');
  }

  if (simulateMode === 'empty') {
    return {
      products: [],
      paymentRuntime: {
        configuredProvider: 'unconfigured',
        livePaymentsEnabled: false,
        sandboxEnabled: false,
        requiresProviderSelection: true,
        supportedModes: ['unconfigured'],
      },
      source: 'preview-empty',
    };
  }

  const res = await fetch('/api/shop/products', {
    method: 'GET',
    credentials: 'same-origin',
    headers: { Accept: 'application/json' },
  });

  if (!res.ok) {
    throw new Error(`Unable to fetch catalog (${res.status}).`);
  }

  return (await res.json()) as ShopCatalogResponse;
}
