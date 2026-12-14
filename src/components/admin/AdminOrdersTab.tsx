import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  PackageOpen,
  RefreshCw,
  Truck,
} from 'lucide-react';
import { formatCentsUsd } from '../../config/shop';
import {
  apiAdminListOrders,
  apiAdminUpdateOrderDelivery,
  type AdminOrderEntry,
  type DeliveryStatus,
} from '../../lib/api';
import { PaymentStatusBadge } from '../shop/PaymentStatusBadge';
import { ConfirmDialog } from './ConfirmDialog';

interface AdminOrdersTabProps {
  canFulfill: boolean;
}

export function AdminOrdersTab({ canFulfill }: AdminOrdersTabProps) {
  const [orders, setOrders] = useState<AdminOrderEntry[]>([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<Record<string, DeliveryStatus>>({});
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [confirmCancel, setConfirmCancel] = useState<AdminOrderEntry | null>(null);

  const load = async (paymentFilter = filter) => {
    setLoading(true);
    setError('');
    try {
      const res = await apiAdminListOrders(paymentFilter);
      setOrders(res.orders);
      const nextStatus: Record<string, DeliveryStatus> = {};
      const nextNotes: Record<string, string> = {};
      for (const ord of res.orders) {
        nextStatus[ord.id] = ord.deliveryStatus;
        nextNotes[ord.id] = ord.deliveryNote ?? '';
      }
      setDraftStatus(nextStatus);
      setDraftNotes(nextNotes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(filter);
  }, [filter]);

  const applyDeliveryUpdate = async (ord: AdminOrderEntry, bypassConfirm = false) => {
    if (!canFulfill) return;
    const status = draftStatus[ord.id] ?? ord.deliveryStatus;
    if (!bypassConfirm && (status === 'canceled' || status === 'hold')) {
      setConfirmCancel(ord);
      return;
    }

    setBusyId(ord.id);
    setError('');
    setSuccess('');
    try {
      await apiAdminUpdateOrderDelivery(ord.id, {
        deliveryStatus: status,
        deliveryNote: draftNotes[ord.id] ?? '',
      });
      setConfirmCancel(null);
      setSuccess(
        `Order #${ord.id.replace(/^ord_/, '')} delivery updated to "${status}".`
      );
      await load(filter);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update delivery status.');
      setConfirmCancel(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white">
            Order &amp; Delivery Management
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Connected live to stored D1 orders. Inspect verified payment state, itemized breakdown, and delivery fulfillment.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            aria-label="Filter by payment status"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="min-h-[40px] rounded-xl border border-white/15 bg-[#0d1017] px-3 text-xs sm:text-sm text-white"
          >
            <option value="all">All Payment States</option>
            <option value="paid">Paid</option>
            <option value="pending">Awaiting Webhook</option>
            <option value="unconfigured">Live Disabled</option>
            <option value="failed">Failed</option>
            <option value="canceled">Canceled</option>
          </select>

          <button
            type="button"
            onClick={() => void load(filter)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-3.5 text-xs text-red-200">
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>{success}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2].map((n) => (
            <div key={n} className="h-32 rounded-2xl border border-white/10 bg-[#0d1017]" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0d1017] p-8 text-center space-y-2">
          <PackageOpen className="mx-auto w-8 h-8 text-slate-400" />
          <p className="text-sm font-semibold text-white">No stored orders found</p>
          <p className="text-xs text-slate-400">
            No customer orders match the selected payment filter yet.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => {
            const expanded = expandedId === ord.id;
            return (
              <div
                key={ord.id}
                className="rounded-2xl border border-white/12 bg-[#0d1017]/95 p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm font-bold text-white">
                        #{ord.id.replace(/^ord_/, '')}
                      </span>
                      <PaymentStatusBadge status={ord.paymentStatus} compact />
                      <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] uppercase text-slate-300">
                        Delivery: {ord.deliveryStatus}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">
                      Buyer: <strong>@{ord.buyerUsername}</strong> ({ord.buyerEmail}) &bull;
                      Target: {ord.targetHandle}
                      {ord.externalPlayerIdSnapshot
                        ? ` • Game ID: ${ord.externalPlayerIdSnapshot}`
                        : ''}
                    </p>
                    <p className="text-xs text-slate-400">
                      Items: {ord.items.map((i) => `${i.quantity}x ${i.productName}`).join(', ')}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xl font-bold text-[#fde047]">
                      {formatCentsUsd(ord.subtotalCents)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : ord.id)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
                    >
                      <span>Details</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${
                          expanded ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="rounded-xl border border-white/10 bg-[#07080b]/85 p-4 space-y-2 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-slate-300">
                      <div>
                        <span className="text-slate-500 block font-mono text-[10px] uppercase">
                          Created At
                        </span>
                        <span>{new Date(ord.createdAt).toLocaleString()}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block font-mono text-[10px] uppercase">
                          Provider &amp; Ref
                        </span>
                        <span className="font-mono">
                          {ord.paymentProvider} ({ord.providerCheckoutId || 'none'})
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block font-mono text-[10px] uppercase">
                          GE Coins
                        </span>
                        <span className="font-mono text-[#fde047]">
                          {ord.totalGeCoins.toLocaleString()} GE
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block font-mono text-[10px] uppercase">
                          Paid / Delivered At
                        </span>
                        <span>
                          {ord.paidAt
                            ? `Paid ${new Date(ord.paidAt).toLocaleDateString()}`
                            : 'Not settled'}
                          {ord.deliveredAt
                            ? ` • Delivered ${new Date(ord.deliveredAt).toLocaleDateString()}`
                            : ''}
                        </span>
                      </div>
                    </div>

                    {ord.failureReason && (
                      <p className="text-red-300 pt-1">
                        Last failure reason: {ord.failureReason}
                      </p>
                    )}

                    <div className="pt-2 border-t border-white/10 space-y-1">
                      {ord.items.map((item) => (
                        <div key={item.id} className="flex justify-between text-slate-200">
                          <span>
                            {item.quantity} &times; {item.productName}
                          </span>
                          <span className="font-mono">
                            {formatCentsUsd(item.lineTotalCents)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {canFulfill && (
                  <div className="pt-3 border-t border-white/10 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                    <div className="sm:col-span-4 flex items-center gap-2">
                      <Truck className="w-4 h-4 text-[#fde047] shrink-0" />
                      <select
                        aria-label={`Delivery status for ${ord.id}`}
                        value={draftStatus[ord.id] ?? ord.deliveryStatus}
                        onChange={(e) =>
                          setDraftStatus((prev) => ({
                            ...prev,
                            [ord.id]: e.target.value as DeliveryStatus,
                          }))
                        }
                        className="w-full min-h-[38px] rounded-lg border border-white/15 bg-[#07080b] px-2.5 text-xs text-white"
                      >
                        <option value="pending">pending</option>
                        <option value="queued">queued</option>
                        <option value="delivered">delivered (paid only)</option>
                        <option value="hold">hold</option>
                        <option value="canceled">canceled</option>
                      </select>
                    </div>

                    <input
                      type="text"
                      placeholder="Optional staff fulfillment note..."
                      value={draftNotes[ord.id] ?? ''}
                      onChange={(e) =>
                        setDraftNotes((prev) => ({ ...prev, [ord.id]: e.target.value }))
                      }
                      className="sm:col-span-5 min-h-[38px] rounded-lg border border-white/15 bg-[#07080b] px-3 text-xs text-white placeholder:text-slate-500"
                    />

                    <button
                      type="button"
                      disabled={busyId === ord.id}
                      onClick={() => void applyDeliveryUpdate(ord)}
                      className="sm:col-span-3 inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-[#f5c518] px-3 text-xs font-bold text-[#07080b] hover:brightness-105 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{busyId === ord.id ? 'Saving...' : 'Save Delivery'}</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={confirmCancel !== null}
        title="Confirm Delivery Hold / Cancellation?"
        description={`You are setting order #${confirmCancel?.id.replace(/^ord_/, '') ?? ''} delivery status to "${
          confirmCancel ? draftStatus[confirmCancel.id] : ''
        }". This action will be recorded in the audit log.`}
        confirmLabel="Confirm Status Change"
        tone="warning"
        busy={busyId !== null}
        onConfirm={() => confirmCancel && void applyDeliveryUpdate(confirmCancel, true)}
        onCancel={() => setConfirmCancel(null)}
      />
    </div>
  );
}
