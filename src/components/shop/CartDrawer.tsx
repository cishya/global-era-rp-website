import { useEffect } from 'react';
import {
  ArrowRight,
  Lock,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatSampleUsd,
  GE_COIN_ASSETS,
  type CartItem,
  type ShopProduct,
} from '../../config/shop';
import type { ShopTranslations } from '../../i18n/shopTranslations';
import type { CitizenUser } from '../AuthModal';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  products: ShopProduct[];
  user: CitizenUser | null;
  t: ShopTranslations;
  onClose: () => void;
  onUpdateQty: (productId: string, nextQty: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  onProceedToCheckout: () => void;
}

export function CartDrawer({
  open,
  items,
  products,
  user,
  t,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOpenAuth,
  onProceedToCheckout,
}: CartDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const lineItems = items
    .map((cartItem) => {
      const product = products.find((p) => p.id === cartItem.productId);
      return product ? { ...cartItem, product } : null;
    })
    .filter((entry): entry is { productId: string; quantity: number; product: ShopProduct } =>
      entry !== null
    );

  const subtotalUsd = lineItems.reduce(
    (sum, item) => sum + item.product.samplePriceUsd * item.quantity,
    0
  );

  const totalCoins = lineItems.reduce(
    (sum, item) => sum + (item.product.geCoinsIncluded ?? 0) * item.quantity,
    0
  );

  const totalCount = lineItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shop-cart-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <aside
        className="relative flex h-full w-full max-w-md flex-col border-l border-white/15 bg-[#0d1017] shadow-[-24px_0_72px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-[2px] w-full bg-gradient-to-r from-[#f5c518] via-slate-300 to-transparent" />

        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 py-4 sm:px-6">
          <div>
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#fde047]" />
              <h2
                id="shop-cart-drawer-title"
                className="font-display text-2xl font-extrabold uppercase tracking-tight text-white"
              >
                {t.cartTitle} ({totalCount})
              </h2>
            </div>
            <p className="mt-0.5 font-mono text-[11px] uppercase tracking-wider text-slate-400">
              {t.cartSubtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeModal}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cart Content */}
        {!user ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#f5c518]/30 bg-[#f5c518]/10 text-[#fde047]">
              <Lock className="w-7 h-7" />
            </div>
            <h3 className="mt-5 font-display text-2xl font-bold uppercase text-white">
              Sign In Required
            </h3>
            <p className="mt-2 max-w-xs text-sm text-slate-400 leading-relaxed">
              Your cart is connected to your Citizen profile so items and orders stay private to your account.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth('login');
                }}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] px-5 text-sm font-semibold text-white hover:bg-white/10 cursor-pointer"
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth('signup');
                }}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-5 text-sm font-bold text-[#07080b] cursor-pointer hover:brightness-105"
              >
                Sign Up
              </button>
            </div>
          </div>
        ) : lineItems.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] text-slate-400">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <h3 className="mt-5 font-display text-2xl font-bold uppercase text-white">
              {t.cartEmptyTitle}
            </h3>
            <p className="mt-2 max-w-xs text-sm text-slate-400 leading-relaxed">
              {t.cartEmptyBody}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-6 text-sm font-bold text-[#07080b] cursor-pointer hover:brightness-105"
            >
              {t.cartBrowseCta}
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6 space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#fde047]">
                  {t.placeholderBadge}
                </span>
                <button
                  type="button"
                  onClick={onClearCart}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-red-300 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t.cartClear}</span>
                </button>
              </div>

              {lineItems.map(({ product, quantity }) => (
                <div
                  key={product.id}
                  className="rounded-xl border border-white/10 bg-[#07080b]/85 p-3.5 flex gap-3.5"
                >
                  <img
                    src={product.image}
                    alt={product.imageAlt}
                    className="h-16 w-24 shrink-0 rounded-lg border border-white/10 object-cover bg-[#0d1017]"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-white leading-snug truncate">
                        {product.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(product.id)}
                        aria-label={`${t.cartRemove} ${product.name}`}
                        className="text-slate-500 hover:text-red-300 cursor-pointer shrink-0 p-0.5"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="mt-0.5 font-mono text-xs text-slate-400">
                      {formatSampleUsd(product.samplePriceUsd)} ({t.samplePriceTag})
                    </p>

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-lg border border-white/12 bg-[#0d1017] p-0.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, quantity - 1)}
                          aria-label="Decrease quantity"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center font-mono text-xs font-bold text-white">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, Math.min(10, quantity + 1))}
                          aria-label="Increase quantity"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="font-mono text-sm font-bold text-[#fde047]">
                        {formatSampleUsd(product.samplePriceUsd * quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {/* Payment Disabled / Provider Pending Explanation */}
              <div className="rounded-xl border border-[#f5c518]/30 bg-[#f5c518]/[0.07] p-3.5">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#fde047]">
                  {t.cartDemoNoticeTitle}
                </p>
                <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                  {t.cartDemoNoticeBody}
                </p>
              </div>
            </div>

            {/* Totals & Checkout Route Footer */}
            <div className="border-t border-white/10 bg-[#07080b]/95 p-5 sm:p-6 space-y-3">
              {totalCoins > 0 && (
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span>{t.cartEstCoins}</span>
                  <span className="inline-flex items-center gap-1.5 font-mono font-bold text-[#fde047]">
                    <img
                      src={GE_COIN_ASSETS.iconWebp}
                      alt=""
                      aria-hidden="true"
                      className="h-4 w-4 rounded-full object-contain"
                    />
                    {totalCoins.toLocaleString()} GE
                  </span>
                </div>
              )}

              <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium text-slate-300">
                  {t.cartSampleSubtotal}
                </span>
                <span className="font-mono text-2xl font-bold text-white">
                  {formatSampleUsd(subtotalUsd)}
                </span>
              </div>

              <p className="text-[11px] text-slate-400">{t.priceDisclaimer}</p>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onProceedToCheckout();
                }}
                className="inline-flex w-full min-h-[46px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-4 text-xs sm:text-sm font-bold text-[#07080b] shadow-[0_8px_24px_rgba(245,197,24,0.22)] hover:brightness-105 cursor-pointer transition-all"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 pt-0.5">
                <Lock className="w-3.5 h-3.5 text-[#fde047] shrink-0" />
                <span>{t.cartCheckoutDisabledBtn}</span>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
