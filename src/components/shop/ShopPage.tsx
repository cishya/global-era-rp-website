import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  History,
  PackageOpen,
  RefreshCw,
  Search,
  ShieldAlert,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  fetchShopCatalog,
  GE_COIN_ASSETS,
  type CartItem,
  type CatalogStateMode,
  type ShopProduct,
} from '../../config/shop';
import { useLanguage } from '../../context/LanguageContext';
import {
  SHOP_TRANSLATIONS,
  type ShopCategoryId,
} from '../../i18n/shopTranslations';
import type { ApiPaymentRuntime } from '../../lib/api';
import type { CitizenUser } from '../AuthModal';
import { StudioMark } from '../StudioMark';
import { CartDrawer } from './CartDrawer';
import { ProductCard } from './ProductCard';
import { ProductDetailModal } from './ProductDetailModal';

interface ShopPageProps {
  user: CitizenUser | null;
  cart: CartItem[];
  catalogCache: ShopProduct[];
  cartOpen: boolean;
  onSetCartOpen: (open: boolean) => void;
  onAddToCart: (product: ShopProduct, quantity?: number) => void;
  onUpdateCartQty: (productId: string, nextQty: number) => void;
  onRemoveCartItem: (productId: string) => void;
  onClearCart: () => void;
  onNavigateHome: () => void;
  onOpenCheckout: () => void;
  onOpenOrders: () => void;
  onCatalogLoaded: (products: ShopProduct[], runtime: ApiPaymentRuntime) => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  noticeHeadlineOverride?: string;
}

type SortOption = 'featured' | 'price-asc' | 'price-desc';

const CATEGORY_ORDER: ShopCategoryId[] = ['all', 'currency', 'vip', 'items', 'digital'];
const PREVIEW_STATES: CatalogStateMode[] = ['ready', 'loading', 'empty', 'error'];

function readInitialCatalogMode(): CatalogStateMode {
  try {
    const param = new URLSearchParams(window.location.search).get('shopState');
    if (param === 'loading' || param === 'empty' || param === 'error') {
      return param;
    }
  } catch {
    // Ignore URL parse errors
  }
  return 'ready';
}

export function ShopPage({
  user,
  cart,
  catalogCache,
  cartOpen,
  onSetCartOpen,
  onAddToCart,
  onUpdateCartQty,
  onRemoveCartItem,
  onClearCart,
  onNavigateHome,
  onOpenCheckout,
  onOpenOrders,
  onCatalogLoaded,
  onOpenAuth,
  noticeHeadlineOverride,
}: ShopPageProps) {
  const { lang } = useLanguage();
  const t = SHOP_TRANSLATIONS[lang] ?? SHOP_TRANSLATIONS.en;

  const [stateMode, setStateMode] = useState<CatalogStateMode>(readInitialCatalogMode);
  const [products, setProducts] = useState<ShopProduct[]>(catalogCache);
  const [loading, setLoading] = useState<boolean>(catalogCache.length === 0);
  const [error, setError] = useState<boolean>(false);

  const [category, setCategory] = useState<ShopCategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [selectedProduct, setSelectedProduct] = useState<ShopProduct | null>(null);
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

  const loadCatalog = useCallback(async (mode: CatalogStateMode) => {
    setError(false);
    setLoading(true);

    if (mode === 'loading') {
      setProducts([]);
      return;
    }

    try {
      const response = await fetchShopCatalog(mode);
      setProducts(response.products);
      if (mode === 'ready') {
        onCatalogLoaded(response.products, response.paymentRuntime);
      }
    } catch {
      setProducts([]);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [onCatalogLoaded]);

  useEffect(() => {
    void loadCatalog(stateMode);
  }, [stateMode, loadCatalog]);

  useEffect(() => {
    if (!recentlyAddedId) return;
    const timer = window.setTimeout(() => setRecentlyAddedId(null), 1300);
    return () => window.clearTimeout(timer);
  }, [recentlyAddedId]);

  const handleStateSwitch = (mode: CatalogStateMode) => {
    setStateMode(mode);
    if (mode === 'ready' && stateMode === 'error') {
      void loadCatalog('ready');
    }
  };

  const handleCardAdd = (product: ShopProduct) => {
    onAddToCart(product, 1);
    if (user) {
      setRecentlyAddedId(product.id);
    }
  };

  const cartItemCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.shortDescription.toLowerCase().includes(q) ||
        (item.badgeLabel?.toLowerCase().includes(q) ?? false)
      );
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.samplePriceUsd - b.samplePriceUsd);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.samplePriceUsd - a.samplePriceUsd);
    }
    return list;
  }, [products, category, searchQuery, sortBy]);

  return (
    <section
      aria-label="Global Era RP Web Shop"
      className="relative min-h-screen pt-24 pb-20 sm:pt-28 sm:pb-24 bg-[#07080b] overflow-hidden"
    >
      {/* Background Architectural Grid & Ambient Glow */}
      <div className="pointer-events-none absolute inset-0 bg-architectural-grid opacity-45" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-96 w-[52rem] rounded-full bg-[#f5c518]/[0.07] blur-[140px]"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Breadcrumb + Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-slate-400 hover:text-[#fde047] cursor-pointer transition-colors mb-4"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t.backToHome}</span>
            </button>

            <div className="block">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#f5c518]/35 bg-[#f5c518]/10 px-3.5 py-1.5">
                <StudioMark
                  variant="mark"
                  className="h-4 w-4 shrink-0"
                  alt="Bort Studios emblem"
                />
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#fde047]">
                  {t.badge}
                </span>
              </div>
            </div>

            <h1 className="mt-4 font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold uppercase tracking-tight text-white leading-[0.95]">
              {t.titlePrefix}{' '}
              <span className="gold-metallic-text">{t.titleHighlight}</span>
            </h1>

            <p className="mt-4 text-base sm:text-lg text-slate-300 leading-relaxed">
              {t.subtitle}
            </p>
          </div>

          {/* Header Action Buttons: Purchase History + Cart Launcher */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenOrders}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0d1017]/90 px-4 text-xs sm:text-sm font-semibold text-slate-200 hover:border-[#f5c518]/40 hover:text-[#fde047] cursor-pointer transition-colors"
            >
              <History className="w-4 h-4 text-[#fde047]" />
              <span>Orders &amp; Profile</span>
            </button>

            <button
              type="button"
              onClick={() => onSetCartOpen(true)}
              className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-6 text-sm sm:text-base font-bold text-[#07080b] shadow-[0_10px_28px_rgba(245,197,24,0.22)] hover:brightness-105 cursor-pointer transition-all"
            >
              <ShoppingBag className="w-5 h-5" />
              <span>{t.openCart}</span>
              <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-full bg-[#07080b] px-1.5 font-mono text-xs font-bold text-[#fde047]">
                {cartItemCount}
              </span>
            </button>
          </div>
        </div>

        {/* Official In-Game Currency Reference Showcase */}
        <div className="mt-8 rounded-2xl border border-[#f5c518]/30 bg-gradient-to-r from-[#141824]/95 via-[#0d1017]/95 to-[#141824]/95 p-5 sm:p-6 shadow-[0_14px_42px_rgba(0,0,0,0.5)]">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div className="relative shrink-0">
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-[#f5c518]/25 blur-xl"
              />
              <picture>
                <source srcSet={GE_COIN_ASSETS.cutoutWebp} type="image/webp" />
                <img
                  src={GE_COIN_ASSETS.cutoutPng}
                  alt="Official Global Era RP GE Coin in-game currency emblem"
                  width={96}
                  height={96}
                  className="relative h-20 w-20 sm:h-24 sm:w-24 object-contain drop-shadow-[0_6px_18px_rgba(245,197,24,0.35)]"
                />
              </picture>
            </div>

            <div className="flex-1 min-w-0">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#fde047]">
                {t.currencyRefEyebrow}
              </p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold uppercase text-white">
                {t.currencyRefTitle}
              </h2>
              <p className="mt-1.5 text-sm text-slate-300 leading-relaxed max-w-3xl">
                {t.currencyRefBody}
              </p>
            </div>
          </div>
        </div>

        {/* Placeholder Notice & UI State Switcher */}
        <div className="mt-5 rounded-2xl border border-amber-400/30 bg-[#0d1017]/90 p-4 sm:p-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-[#fde047] shrink-0 mt-0.5" />
              <div>
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#fde047]">
                  {noticeHeadlineOverride || t.placeholderBannerTitle}
                </p>
                <p className="mt-1 text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {t.placeholderBannerBody}
                </p>
              </div>
            </div>

            {/* State Preview Buttons (Ready / Loading / Empty / Error) */}
            <div className="flex flex-wrap items-center gap-1.5 shrink-0 rounded-xl border border-white/10 bg-[#07080b] p-1.5">
              <span className="px-2 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                {t.previewControlsLabel}
              </span>
              {PREVIEW_STATES.map((mode) => {
                const active = stateMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => handleStateSwitch(mode)}
                    aria-pressed={active}
                    className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#f5c518] text-[#07080b]'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {t.previewModes[mode]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Category Filter Tabs + Search + Sort Bar */}
        <div className="mt-8 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Shop categories"
            className="flex flex-wrap gap-2"
          >
            {CATEGORY_ORDER.map((catId) => {
              const selected = category === catId;
              return (
                <button
                  key={catId}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setCategory(catId)}
                  className={`min-h-[40px] rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer transition-all ${
                    selected
                      ? 'bg-[#f5c518] text-[#07080b] shadow-[0_6px_20px_rgba(245,197,24,0.22)]'
                      : 'border border-white/12 bg-[#0d1017] text-slate-300 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {t.categories[catId]}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 xl:w-auto">
            <div className="relative flex-1 sm:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                aria-label={t.searchPlaceholder}
                className="w-full min-h-[42px] rounded-xl border border-white/12 bg-[#0d1017] pl-10 pr-9 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#f5c518] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <select
              aria-label={t.sortLabel}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="min-h-[42px] rounded-xl border border-white/12 bg-[#0d1017] px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-200 focus:border-[#f5c518] focus:outline-none cursor-pointer"
            >
              <option value="featured">{t.sortFeatured}</option>
              <option value="price-asc">{t.sortPriceAsc}</option>
              <option value="price-desc">{t.sortPriceDesc}</option>
            </select>
          </div>
        </div>

        {/* Catalog Body: Loading / Error / Empty / Ready */}
        <div className="mt-8">
          {loading ? (
            <div
              aria-busy="true"
              aria-label={t.loadingLabel}
              className="space-y-4"
            >
              <p className="font-mono text-xs uppercase tracking-wider text-slate-400">
                {t.loadingLabel}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d1017]/90 animate-pulse"
                  >
                    <div className="aspect-[16/10] w-full bg-white/[0.05]" />
                    <div className="p-5 sm:p-6 space-y-3">
                      <div className="h-3 w-24 rounded bg-white/[0.06]" />
                      <div className="h-6 w-3/4 rounded bg-white/[0.08]" />
                      <div className="h-4 w-full rounded bg-white/[0.05]" />
                      <div className="h-4 w-5/6 rounded bg-white/[0.05]" />
                      <div className="pt-4 border-t border-white/10 flex gap-2.5">
                        <div className="h-10 w-2/5 rounded-xl bg-white/[0.06]" />
                        <div className="h-10 w-3/5 rounded-xl bg-[#f5c518]/20" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : error ? (
            <div
              role="alert"
              className="rounded-2xl border border-red-500/35 bg-[#0d1017] p-8 sm:p-12 text-center max-w-xl mx-auto my-8"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-red-500/35 bg-red-500/10 text-red-400">
                <AlertTriangle className="w-7 h-7" />
              </div>
              <h2 className="mt-5 font-display text-3xl font-extrabold uppercase text-white">
                {t.errorTitle}
              </h2>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                {t.errorBody}
              </p>
              <button
                type="button"
                onClick={() => handleStateSwitch('ready')}
                className="mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-6 text-sm font-bold text-[#07080b] cursor-pointer hover:brightness-105"
              >
                <RefreshCw className="w-4 h-4" />
                <span>{t.errorRetryBtn}</span>
              </button>
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#0d1017] p-8 sm:p-12 text-center max-w-xl mx-auto my-8">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.04] text-slate-300">
                <PackageOpen className="w-7 h-7" />
              </div>
              <h2 className="mt-5 font-display text-3xl font-extrabold uppercase text-white">
                {t.emptyCatalogTitle}
              </h2>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                {t.emptyCatalogBody}
              </p>
              <button
                type="button"
                onClick={() => handleStateSwitch('ready')}
                className="mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#f5c518]/40 bg-[#f5c518]/12 px-6 text-sm font-bold text-[#fde047] cursor-pointer hover:bg-[#f5c518]/20"
              >
                <RefreshCw className="w-4 h-4" />
                <span>{t.errorRetryBtn}</span>
              </button>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#0d1017] p-8 sm:p-12 text-center max-w-xl mx-auto my-8">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.04] text-slate-300">
                <Search className="w-7 h-7" />
              </div>
              <h2 className="mt-5 font-display text-3xl font-extrabold uppercase text-white">
                {t.emptyFilterTitle}
              </h2>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                {t.emptyFilterBody}
              </p>
              <button
                type="button"
                onClick={() => {
                  setCategory('all');
                  setSearchQuery('');
                }}
                className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-6 text-sm font-bold text-[#07080b] cursor-pointer hover:brightness-105"
              >
                {t.emptyResetBtn}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {filteredProducts.map((product) => {
                const inCartQty =
                  cart.find((c) => c.productId === product.id)?.quantity ?? 0;
                return (
                  <ProductCard
                    key={product.id}
                    product={product}
                    t={t}
                    cartQuantity={inCartQty}
                    justAdded={recentlyAddedId === product.id}
                    onAddToCart={handleCardAdd}
                    onViewDetails={(p) => setSelectedProduct(p)}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={selectedProduct}
        t={t}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={(product, qty) => {
          onAddToCart(product, qty);
          if (user) {
            setRecentlyAddedId(product.id);
          }
        }}
      />

      {/* Slide-Over Shopping Cart Drawer */}
      <CartDrawer
        open={cartOpen}
        items={cart}
        products={catalogCache.length > 0 ? catalogCache : products}
        user={user}
        t={t}
        onClose={() => onSetCartOpen(false)}
        onUpdateQty={onUpdateCartQty}
        onRemoveItem={onRemoveCartItem}
        onClearCart={onClearCart}
        onOpenAuth={onOpenAuth}
        onProceedToCheckout={onOpenCheckout}
      />
    </section>
  );
}
