import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  tone?: 'danger' | 'warning';
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm Action',
  tone = 'warning',
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-confirm-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0d1017] p-6 shadow-[0_24px_72px_rgba(0,0,0,0.9)] relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel dialog"
          className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-start gap-3.5 pr-6">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
              tone === 'danger'
                ? 'border-red-500/40 bg-red-500/15 text-red-300'
                : 'border-[#f5c518]/40 bg-[#f5c518]/12 text-[#fde047]'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </span>
          <div>
            <h3
              id="admin-confirm-title"
              className="font-display text-2xl font-bold uppercase text-white"
            >
              {title}
            </h3>
            <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">{description}</p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="min-h-[40px] rounded-xl border border-white/15 bg-white/5 px-4 text-xs sm:text-sm font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`min-h-[40px] rounded-xl px-5 text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-60 ${
              tone === 'danger'
                ? 'bg-red-500 text-white hover:bg-red-400'
                : 'bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] text-[#07080b] hover:brightness-105'
            }`}
          >
            {busy ? 'Applying...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
