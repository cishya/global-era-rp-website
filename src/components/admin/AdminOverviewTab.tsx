import { useEffect, useState } from 'react';
import {
  Activity,
  DollarSign,
  Megaphone,
  Package,
  RefreshCw,
  ShoppingCart,
  Users,
} from 'lucide-react';
import { formatCentsUsd } from '../../config/shop';
import { apiAdminOverview, type AdminOverviewData } from '../../lib/api';
import { PaymentStatusBadge } from '../shop/PaymentStatusBadge';

export function AdminOverviewTab() {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiAdminOverview();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-28 rounded-2xl border border-white/10 bg-[#0d1017]" />
        ))}
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-red-500/35 bg-[#0d1017] p-6 text-sm text-red-200">
        {error || 'Overview unavailable.'}
      </div>
    );
  }

  const s = data.stats;

  const cards = [
    {
      label: 'Active / Total Products',
      value: `${s.activeProducts} / ${s.totalProducts}`,
      sub: 'D1 Storefront Catalog',
      icon: Package,
    },
    {
      label: 'Total / Paid Orders',
      value: `${s.totalOrders} (${s.paidOrders} paid)`,
      sub: `${s.pendingOrders} pending • ${s.deliveredOrders} delivered`,
      icon: ShoppingCart,
    },
    {
      label: 'Verified Sales (Sample)',
      value: formatCentsUsd(s.paidSalesCents),
      sub: `Pipeline gross: ${formatCentsUsd(s.grossPipelineCents)}`,
      icon: DollarSign,
    },
    {
      label: 'Citizens & Staff / News',
      value: `${s.registeredCitizens} users (${s.activeStaff} staff)`,
      sub: `${s.publishedAnnouncements} live announcement(s)`,
      icon: Users,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white">
          Studio Overview
        </h2>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-white/10 bg-[#0d1017]/95 p-5 space-y-2"
            >
              <div className="flex items-center justify-between text-slate-400">
                <span className="font-mono text-[10px] uppercase tracking-wider">
                  {card.label}
                </span>
                <Icon className="w-4 h-4 text-[#fde047]" />
              </div>
              <p className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                {card.value}
              </p>
              <p className="text-xs text-slate-400">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Recent Activity Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#0d1017]/95 p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="w-4 h-4 text-[#fde047]" />
            <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-slate-300">
              Recent Shop Activity
            </h3>
          </div>

          {data.recentOrders.length === 0 ? (
            <p className="text-sm text-slate-400 py-4">No orders created yet.</p>
          ) : (
            <div className="space-y-2.5">
              {data.recentOrders.map((ord) => (
                <div
                  key={ord.id}
                  className="rounded-xl border border-white/10 bg-[#07080b]/80 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-bold text-white">
                      #{ord.id.replace(/^ord_/, '')}{' '}
                      <span className="text-slate-400 font-normal">
                        &bull; {ord.username ?? ord.target_handle}
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Delivery: {ord.delivery_status} &bull; {ord.payment_provider}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <PaymentStatusBadge status={ord.payment_status} compact />
                    <span className="font-mono text-sm font-bold text-[#fde047]">
                      {formatCentsUsd(ord.subtotal_cents)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#0d1017]/95 p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <Megaphone className="w-4 h-4 text-[#fde047]" />
            <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-slate-300">
              Latest Staff Audit Activity
            </h3>
          </div>

          {data.recentAuditLogs.length === 0 ? (
            <p className="text-sm text-slate-400 py-4">No sensitive actions logged yet.</p>
          ) : (
            <div className="space-y-2.5">
              {data.recentAuditLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-white/10 bg-[#07080b]/80 px-3.5 py-2.5"
                >
                  <p className="text-xs font-semibold text-white">{log.summary}</p>
                  <p className="mt-1 font-mono text-[10px] text-slate-400">
                    @{log.actor_username} ({log.actor_role}) &bull; {log.action}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
