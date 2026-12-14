import { AlertTriangle, CheckCircle2, Clock, Lock, XCircle } from 'lucide-react';
import type { PaymentStatus } from '../../lib/api';

interface PaymentStatusBadgeProps {
  status: PaymentStatus;
  compact?: boolean;
}

const STATUS_META: Record<
  PaymentStatus,
  { label: string; className: string; icon: 'paid' | 'pending' | 'unconfigured' | 'failed' | 'canceled' }
> = {
  paid: {
    label: 'Paid & Verified',
    className: 'border-emerald-500/40 bg-emerald-500/12 text-emerald-300',
    icon: 'paid',
  },
  pending: {
    label: 'Awaiting Webhook',
    className: 'border-amber-400/45 bg-amber-400/12 text-amber-300',
    icon: 'pending',
  },
  unconfigured: {
    label: 'Live Payments Disabled',
    className: 'border-[#f5c518]/40 bg-[#f5c518]/10 text-[#fde047]',
    icon: 'unconfigured',
  },
  failed: {
    label: 'Payment Failed',
    className: 'border-red-500/45 bg-red-500/12 text-red-300',
    icon: 'failed',
  },
  canceled: {
    label: 'Canceled',
    className: 'border-white/20 bg-white/[0.06] text-slate-300',
    icon: 'canceled',
  },
  refunded: {
    label: 'Refunded',
    className: 'border-sky-400/40 bg-sky-400/10 text-sky-300',
    icon: 'canceled',
  },
};

export function PaymentStatusBadge({ status, compact = false }: PaymentStatusBadgeProps) {
  const meta = STATUS_META[status] ?? STATUS_META.unconfigured;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-mono uppercase tracking-wider font-semibold ${
        compact ? 'px-2.5 py-0.5 text-[10px]' : 'px-3 py-1 text-[11px]'
      } ${meta.className}`}
    >
      {meta.icon === 'paid' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
      {meta.icon === 'pending' && <Clock className="w-3.5 h-3.5 shrink-0 animate-pulse" />}
      {meta.icon === 'unconfigured' && <Lock className="w-3.5 h-3.5 shrink-0" />}
      {meta.icon === 'failed' && <AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
      {meta.icon === 'canceled' && <XCircle className="w-3.5 h-3.5 shrink-0" />}
      <span>{meta.label}</span>
    </span>
  );
}
