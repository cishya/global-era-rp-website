import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  FlaskConical,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { formatCentsUsd, GE_COIN_ASSETS } from '../../config/shop';
import {
  apiCancelOrder,
  apiGetOrder,
  apiRetryOrder,
  apiSimulateSandboxWebhook,
  type ApiOrder,
  type ApiPaymentRuntime,
} from '../../lib/api';
import type { CitizenUser } from '../AuthModal';
import { PaymentStatusBadge } from './PaymentStatusBadge';

interface OrderConfirmationPageProps {
  orderId: string;
  user: CitizenUser | null;
  onBackToShop: () => void;
  onOpenHistory: () => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
}

export function OrderConfirmationPage({
  orderId,
  user,
  onBackToShop,
  onOpenHistory,
  onOpenAuth,
}: OrderConfirmationPageProps) {
  const [order, setOrder] = useState<ApiOrder | null>(null);
  const [runtime, setRuntime] = useState<ApiPaymentRuntime | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);
  const [error, setError] = useState('');
  const [actionNotice, setActionNotice] = useState('');

  // Detect any untrusted frontend query parameter attempt (e.g., ?payment=success)
  const untrustedUrlClaim = (() => {
    try {
      const p = new URLSearchParams(window.location.search);
      return p.get('payment') || p.get('status');
    } catch {
      return null;
    }
  })();

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiGetOrder(orderId);
      setOrder(res.order);
      setRuntime(res.paymentRuntime);
    } catch (err) {
      setOrder(null);
      setError(
        err instanceof Error ? err.message : 'Unable to fetch verified order details.'
      );
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder, user?.id]);

  const handleRetry = async () => {
    if (!order) return;
    setActionBusy(true);
    setActionNotice('');
    setError('');
    try {
      const res = await apiRetryOrder(order.id, `retry_${crypto.randomUUID()}`);
      setOrder(res.order);
      setRuntime(res.paymentRuntime);
      setActionNotice('Created new checkout attempt safely.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Retry failed.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleCancel = async () => {
    if (!order) return;
    setActionBusy(true);
    setActionNotice('');
    setError('');
    try {
      const res = await apiCancelOrder(order.id);
      setOrder(res.order);
      setRuntime(res.paymentRuntime);
      setActionNotice('Order was canceled.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cancel failed.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleSandboxOutcome = async (outcome: 'succeeded' | 'failed' | 'canceled') => {
    if (!order) return;
    setActionBusy(true);
    setActionNotice('');
    setError('');
    try {
      const res = await apiSimulateSandboxWebhook(
        order.id,
        outcome,
        outcome === 'failed' ? 'Simulated decline via signed sandbox webhook' : undefined
      );
      setOrder(res.order);
      setRuntime(res.paymentRuntime);
      setActionNotice(
        `Signed server webhook (${outcome}) verified and applied to database.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sandbox webhook simulation failed.');
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <section
      aria-label="Order Confirmation and Status"
      className="relative min-h-screen pt-24 pb-20 sm:pt-28 sm:pb-24 bg-[#07080b]"
    >
      <div className="pointer-events-none absolute inset-0 bg-architectural-grid opacity-40" />
      <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <button
            type="button"
            onClick={onOpenHistory}
            className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-slate-400 hover:text-[#fde047] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Purchase History</span>
          </button>

          <button
            type="button"
            onClick={onBackToShop}
            className="text-xs font-mono uppercase tracking-[0.16em] text-slate-400 hover:text-white cursor-pointer"
          >
            Back to Web Shop
          </button>
        </div>

        {untrustedUrlClaim && (
          <div className="mb-5 rounded-xl border border-amber-400/35 bg-amber-400/10 p-3.5 flex items-start gap-2.5 text-xs text-amber-200">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
            <span>
              URL query parameter status (&ldquo;{untrustedUrlClaim}&rdquo;) is ignored for security. Displayed status below comes exclusively from server database and verified webhooks.
            </span>
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-white/10 bg-[#0d1017] p-8 animate-pulse space-y-4">
            <div className="h-6 w-48 rounded bg-white/10" />
            <div className="h-10 w-80 rounded bg-white/10" />
            <div className="h-28 w-full rounded-xl bg-white/5" />
          </div>
        ) : !order ? (
          <div className="rounded-2xl border border-red-500/30 bg-[#0d1017] p-8 sm:p-10 text-center space-y-4">
            <AlertTriangle className="mx-auto w-9 h-9 text-red-400" />
            <h1 className="font-display text-3xl font-extrabold uppercase text-white">
              Order Unavailable
            </h1>
            <p className="text-sm text-slate-300 max-w-md mx-auto">
              {error || 'Sign in with the Citizen account that created this order.'}
            </p>
            {!user && (
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-6 text-sm font-bold text-[#07080b] cursor-pointer"
              >
                Log In to Citizen Account
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Main Server-Verified Order Header */}
            <div className="rounded-2xl border border-white/15 bg-[#0d1017]/95 p-6 sm:p-7">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.16em] text-slate-400">
                    Server-Verified Order Status
                  </p>
                  <h1 className="mt-1 font-display text-3xl sm:text-4xl font-extrabold uppercase text-white">
                    Order #{order.id.replace(/^ord_/, '')}
                  </h1>
                  <p className="mt-1 font-mono text-xs text-slate-400">
                    Target: {order.targetHandle}
                    {order.externalPlayerIdSnapshot
                      ? ` • Linked ID: ${order.externalPlayerIdSnapshot}`
                      : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <PaymentStatusBadge status={order.paymentStatus} />
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => void loadOrder()}
                    aria-label="Refresh verified status"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10 cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {order.failureReason && (
                <div className="mt-4 rounded-xl border border-red-500/35 bg-red-500/10 p-3.5 text-xs sm:text-sm text-red-200">
                  <strong>Last Payment Error:</strong> {order.failureReason}
                </div>
              )}

              {actionNotice && (
                <div className="mt-4 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3.5 text-xs sm:text-sm text-emerald-200">
                  {actionNotice}
                </div>
              )}

              {error && (
                <div className="mt-4 rounded-xl border border-red-500/35 bg-red-500/10 p-3.5 text-xs sm:text-sm text-red-200">
                  {error}
                </div>
              )}

              {/* Line Items */}
              <div className="mt-6 rounded-xl border border-white/10 bg-[#07080b]/80 divide-y divide-white/10">
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-white">{item.productName}</p>
                      <p className="font-mono text-xs text-slate-400">
                        Qty {item.quantity} &times; {formatCentsUsd(item.unitPriceCents)}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-bold text-[#fde047]">
                      {formatCentsUsd(item.lineTotalCents)}
                    </span>
                  </div>
                ))}

                <div className="p-4 flex flex-wrap items-center justify-between gap-3 bg-white/[0.02]">
                  {order.totalGeCoins > 0 ? (
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#fde047]">
                      <img
                        src={GE_COIN_ASSETS.iconWebp}
                        alt=""
                        aria-hidden="true"
                        className="h-4 w-4 rounded-full object-contain"
                      />
                      {order.totalGeCoins.toLocaleString()} GE Total
                    </span>
                  ) : (
                    <span className="font-mono text-xs text-slate-400">
                      {order.currencyCode} (Placeholder)
                    </span>
                  )}
                  <span className="font-mono text-xl font-bold text-white">
                    Total: {formatCentsUsd(order.subtotalCents)}
                  </span>
                </div>
              </div>

              {/* Order Retry / Cancel Actions */}
              {order.paymentStatus !== 'paid' && order.paymentStatus !== 'refunded' && (
                <div className="mt-5 flex flex-wrap gap-3">
                  {(order.paymentStatus === 'failed' ||
                    order.paymentStatus === 'canceled' ||
                    order.paymentStatus === 'unconfigured') && (
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => void handleRetry()}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-5 text-xs sm:text-sm font-bold text-[#07080b] cursor-pointer hover:brightness-105 disabled:opacity-60"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Retry Checkout Attempt</span>
                    </button>
                  )}

                  {order.paymentStatus !== 'canceled' && (
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => void handleCancel()}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 text-xs sm:text-sm font-semibold text-slate-200 hover:border-red-400/50 hover:text-red-200 cursor-pointer disabled:opacity-60"
                    >
                      <Ban className="w-4 h-4" />
                      <span>Cancel Order</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Sandbox Webhook Test Panel (Shown ONLY when Sandbox Mode active and Live Payments disabled) */}
            {runtime?.sandboxEnabled &&
              !runtime.livePaymentsEnabled &&
              order.paymentStatus !== 'paid' && (
                <div className="rounded-2xl border border-[#f5c518]/35 bg-[#0d1017] p-5 sm:p-6">
                  <div className="flex items-start gap-3">
                    <FlaskConical className="w-5 h-5 text-[#fde047] shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#fde047]">
                        Sandbox Mode Testing Controls (Non-Live)
                      </p>
                      <p className="mt-1 text-xs sm:text-sm text-slate-300 leading-relaxed">
                        Trigger a server-signed HMAC-SHA256 sandbox webhook against this order to test webhook verification, idempotent replay protection, payment failures, cancellations, and safe retries without real billing.
                      </p>

                      <div className="mt-4 flex flex-wrap gap-2.5">
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => void handleSandboxOutcome('succeeded')}
                          className="min-h-[38px] rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                        >
                          Simulate Paid Webhook
                        </button>
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => void handleSandboxOutcome('failed')}
                          className="min-h-[38px] rounded-lg border border-red-500/40 bg-red-500/15 px-3.5 text-xs font-bold text-red-300 hover:bg-red-500/25 cursor-pointer"
                        >
                          Simulate Failed Webhook
                        </button>
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => void handleSandboxOutcome('canceled')}
                          className="min-h-[38px] rounded-lg border border-white/15 bg-white/[0.05] px-3.5 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
                        >
                          Simulate Canceled Webhook
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

            {/* Attempts Timeline */}
            {order.attempts && order.attempts.length > 0 && (
              <div className="rounded-2xl border border-white/10 bg-[#0d1017]/90 p-5 sm:p-6">
                <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-slate-400">
                  Payment Attempt Audit Log
                </h2>
                <div className="mt-3 space-y-2">
                  {order.attempts.map((attempt) => (
                    <div
                      key={attempt.id}
                      className="rounded-xl border border-white/10 bg-[#07080b]/70 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <span className="font-mono font-bold text-white">
                          Attempt #{attempt.attemptNumber}
                        </span>
                        <span className="ml-2 font-mono text-slate-400">
                          Provider: {attempt.provider}
                        </span>
                        {attempt.errorMessage && (
                          <span className="ml-2 text-red-300">
                            &mdash; {attempt.errorMessage}
                          </span>
                        )}
                      </div>
                      <span className="font-mono uppercase text-[#fde047]">
                        {attempt.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
