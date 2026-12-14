import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Lock,
  LogIn,
  ShieldCheck,
  ShoppingBag,
  UserPlus,
} from 'lucide-react';
import {
  formatSampleUsd,
  GE_COIN_ASSETS,
  type CartItem,
  type ShopProduct,
} from '../../config/shop';
import {
  apiCreateCheckout,
  type ApiPaymentRuntime,
  type ApiPlayerProfile,
} from '../../lib/api';
import type { CitizenUser } from '../AuthModal';

interface CheckoutPageProps {
  user: CitizenUser | null;
  profile: ApiPlayerProfile | null;
  cart: CartItem[];
  products: ShopProduct[];
  paymentRuntime: ApiPaymentRuntime | null;
  onBackToShop: () => void;
  onOrderCreated: (orderId: string) => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  onOpenOrders: () => void;
}

export function CheckoutPage({
  user,
  profile,
  cart,
  products,
  paymentRuntime,
  onBackToShop,
  onOrderCreated,
  onOpenAuth,
  onOpenOrders,
}: CheckoutPageProps) {
  const [targetHandle, setTargetHandle] = useState(
    user ? `@${user.username}` : ''
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Keep a deterministic idempotency key per cart snapshot so double clicks / retries never duplicate orders
  const cartFingerprint = JSON.stringify(cart);
  const [idempotencyKey, setIdempotencyKey] = useState(
    () => `chk_${crypto.randomUUID()}`
  );
  const [lastFingerprint, setLastFingerprint] = useState(cartFingerprint);
  if (lastFingerprint !== cartFingerprint) {
    setLastFingerprint(cartFingerprint);
    setIdempotencyKey(`chk_${crypto.randomUUID()}`);
  }

  const lineItems = useMemo(() => {
    return cart
      .map((entry) => {
        const product = products.find((p) => p.id === entry.productId);
        return product ? { ...entry, product } : null;
      })
      .filter(
        (x): x is { productId: string; quantity: number; product: ShopProduct } =>
          x !== null
      );
  }, [cart, products]);

  const subtotalUsd = lineItems.reduce(
    (sum, item) => sum + item.product.samplePriceUsd * item.quantity,
    0
  );
  const totalGeCoins = lineItems.reduce(
    (sum, item) => sum + (item.product.geCoinsIncluded ?? 0) * item.quantity,
    0
  );

  const handleCheckoutSubmit = async () => {
    if (!user) {
      onOpenAuth('login');
      return;
    }

    const effectiveHandle = (targetHandle.trim() || `@${user.username}`).slice(0, 64);
    if (effectiveHandle.length < 2) {
      setError('Enter a valid target Citizen handle (at least 2 characters).');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const res = await apiCreateCheckout({
        items: lineItems.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
        })),
        targetHandle: effectiveHandle,
        idempotencyKey,
      });
      onOrderCreated(res.order.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to initialize secure order checkout.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-label="Global Era RP Secure Checkout"
      className="relative min-h-screen pt-24 pb-20 sm:pt-28 sm:pb-24 bg-[#07080b] overflow-hidden"
    >
      <div className="pointer-events-none absolute inset-0 bg-architectural-grid opacity-40" />
      <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onBackToShop}
          className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-slate-400 hover:text-[#fde047] cursor-pointer transition-colors mb-5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Web Shop</span>
        </button>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#f5c518]/35 bg-[#f5c518]/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#fde047]">
              <Lock className="w-3.5 h-3.5" />
              <span>Protected Order Checkout</span>
            </span>
            <h1 className="mt-3 font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-white">
              Order <span className="gold-metallic-text">Checkout</span>
            </h1>
          </div>

          <button
            type="button"
            onClick={onOpenOrders}
            className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] px-4 text-xs sm:text-sm font-semibold text-slate-200 hover:border-[#f5c518]/40 hover:text-[#fde047] cursor-pointer transition-colors"
          >
            View Purchase History
          </button>
        </div>

        {/* Payment Gateway Status Callout */}
        <div className="mt-6 rounded-2xl border border-[#f5c518]/35 bg-[#0d1017]/95 p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#fde047] shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs sm:text-sm">
              <p className="font-mono font-bold uppercase tracking-wider text-[#fde047]">
                {paymentRuntime?.sandboxEnabled
                  ? 'Live Payments Disabled • Sandbox Mode Enabled for Local Verification'
                  : 'Live Payments Disabled — Payment Provider Selection Required'}
              </p>
              <p className="text-slate-300 leading-relaxed">
                Submitting checkout creates an idempotency-protected order priced strictly from the server D1 catalog. Real charges stay disabled until you approve a payment provider (for example Stripe, PayPal, or Tebex) and configure live webhook secrets. Orders are only marked paid after authenticated server-side webhook verification.
              </p>
            </div>
          </div>
        </div>

        {lineItems.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-white/10 bg-[#0d1017] p-8 sm:p-12 text-center">
            <ShoppingBag className="mx-auto w-9 h-9 text-slate-400" />
            <h2 className="mt-4 font-display text-3xl font-bold uppercase text-white">
              Your cart is empty
            </h2>
            <p className="mt-2 text-sm text-slate-400 max-w-md mx-auto">
              Select a placeholder currency pack, VIP package, or digital item in the Web Shop before proceeding to checkout.
            </p>
            <button
              type="button"
              onClick={onBackToShop}
              className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-6 text-sm font-bold text-[#07080b] cursor-pointer"
            >
              Return to Shop Catalog
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Account Ownership & Delivery Reference */}
            <div className="lg:col-span-7 space-y-5">
              <div className="rounded-2xl border border-white/10 bg-[#0d1017]/95 p-5 sm:p-6">
                <h2 className="font-display text-2xl font-bold uppercase text-white">
                  1. Citizen Account Verification
                </h2>

                {!user ? (
                  <div className="mt-4 space-y-4">
                    <p className="text-sm text-slate-300 leading-relaxed">
                      Every order belongs strictly to an authenticated Citizen account so your purchase history, payment retries, and future game delivery stay isolated and secure.
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => onOpenAuth('login')}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-5 text-sm font-semibold text-white hover:border-[#f5c518]/40 cursor-pointer"
                      >
                        <LogIn className="w-4 h-4 text-[#fde047]" />
                        <span>Log In</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenAuth('signup')}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-5 text-sm font-bold text-[#07080b] cursor-pointer"
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>Create Citizen Account</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 space-y-4">
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.07] p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                        <div>
                          <p className="text-sm font-bold text-white">
                            Signed in as @{user.username}
                          </p>
                          <p className="font-mono text-xs text-slate-400">
                            {user.email} &bull; {user.platform}
                          </p>
                        </div>
                      </div>
                      {profile?.externalPlayerId ? (
                        <span className="rounded-full border border-[#f5c518]/40 bg-[#f5c518]/10 px-3 py-1 font-mono text-[11px] text-[#fde047]">
                          Linked ID: {profile.externalPlayerId}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={onOpenOrders}
                          className="text-xs font-semibold text-[#fde047] hover:underline cursor-pointer"
                        >
                          Set In-Game Account ID
                        </button>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="checkout-target-handle"
                        className="block font-mono text-[11px] uppercase tracking-wider text-slate-300 mb-1.5"
                      >
                        Target Citizen / Delivery Handle
                      </label>
                      <input
                        id="checkout-target-handle"
                        type="text"
                        value={targetHandle || `@${user.username}`}
                        onChange={(e) => setTargetHandle(e.target.value)}
                        className="w-full min-h-[42px] rounded-xl border border-white/15 bg-[#07080b] px-3.5 py-2 text-sm text-white focus:border-[#f5c518] focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#0d1017]/95 p-5 sm:p-6">
                <h2 className="font-display text-2xl font-bold uppercase text-white">
                  2. Payment Provider Integration
                </h2>
                <div className="mt-3 rounded-xl border border-white/10 bg-[#07080b]/80 p-4 space-y-2 text-xs sm:text-sm text-slate-300">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Active Gateway Adapter</span>
                    <span className="font-mono font-semibold uppercase text-[#fde047]">
                      {paymentRuntime?.configuredProvider ?? 'unconfigured'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Live Card / Real Billing</span>
                    <span className="font-mono font-semibold text-red-300">
                      DISABLED (Approval Required)
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Request Idempotency Key</span>
                    <span className="font-mono text-[11px] text-slate-400 truncate max-w-[200px]">
                      {idempotencyKey}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Server-Authoritative Order Summary */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-[#f5c518]/35 bg-[#0d1017] p-5 sm:p-6 sticky top-24">
                <h2 className="font-display text-2xl font-bold uppercase text-white">
                  Order Summary
                </h2>

                <div className="mt-4 divide-y divide-white/10">
                  {lineItems.map(({ product, quantity }) => (
                    <div key={product.id} className="py-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {product.name}
                        </p>
                        <p className="font-mono text-xs text-slate-400">
                          Qty {quantity} &times; {formatSampleUsd(product.samplePriceUsd)}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-bold text-[#fde047] shrink-0">
                        {formatSampleUsd(product.samplePriceUsd * quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 pt-4 border-t border-white/10 space-y-2.5">
                  {totalGeCoins > 0 && (
                    <div className="flex items-center justify-between text-xs text-slate-300">
                      <span>Total GE Coins (Preview)</span>
                      <span className="inline-flex items-center gap-1.5 font-mono font-bold text-[#fde047]">
                        <img
                          src={GE_COIN_ASSETS.iconWebp}
                          alt=""
                          aria-hidden="true"
                          className="h-4 w-4 rounded-full object-contain"
                        />
                        {totalGeCoins.toLocaleString()} GE
                      </span>
                    </div>
                  )}

                  <div className="flex items-baseline justify-between">
                    <span className="text-sm font-medium text-slate-300">
                      Server-Verified Total (Sample)
                    </span>
                    <span className="font-mono text-2xl font-bold text-white">
                      {formatSampleUsd(subtotalUsd)}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Placeholder totals only. Unit prices are re-computed server-side from the D1 database on submission; client values are never trusted.
                  </p>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="mt-4 flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleCheckoutSubmit()}
                  className="mt-5 inline-flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-5 text-sm font-bold text-[#07080b] shadow-[0_10px_28px_rgba(245,197,24,0.25)] hover:brightness-105 disabled:opacity-60 cursor-pointer transition-all"
                >
                  <Lock className="w-4 h-4" />
                  <span>
                    {!user
                      ? 'Log In to Create Order'
                      : submitting
                      ? 'Creating Protected Order...'
                      : paymentRuntime?.sandboxEnabled
                      ? 'Create Sandbox Order'
                      : 'Save Preview Order (Live Billing Disabled)'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
