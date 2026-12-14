import { useEffect, useState } from 'react';
import { RefreshCw, ScrollText } from 'lucide-react';
import { apiAdminAuditLogs, type AdminAuditLogItem } from '../../lib/api';

export function AdminAuditTab() {
  const [logs, setLogs] = useState<AdminAuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiAdminAuditLogs();
      setLogs(res.logs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load audit logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white">
            Immutable Security Audit Logs
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Server-recorded trail of catalog edits, order fulfillment updates, CMS publishing, staff RBAC changes, and MFA challenges.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-semibold text-slate-200 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-3.5 text-xs text-red-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-32 rounded-2xl border border-white/10 bg-[#0d1017] animate-pulse" />
      ) : logs.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0d1017] p-8 text-center text-sm text-slate-400">
          No sensitive staff actions recorded yet.
        </div>
      ) : (
        <div className="space-y-2.5">
          {logs.map((entry) => (
            <div
              key={entry.id}
              className="rounded-xl border border-white/10 bg-[#0d1017]/95 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <ScrollText className="w-3.5 h-3.5 text-[#fde047]" />
                  <span className="font-mono text-xs font-bold text-[#fde047]">
                    {entry.action}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    target: {entry.targetType}:{entry.targetId}
                  </span>
                </div>
                <p className="text-sm text-white">{entry.summary}</p>
                <p className="font-mono text-[11px] text-slate-400">
                  Actor: @{entry.actorUsername} ({entry.actorRole}) &bull; IP:{' '}
                  {entry.ipAddress ?? 'unknown'}
                </p>
              </div>
              <span className="font-mono text-[11px] text-slate-400 shrink-0">
                {new Date(entry.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
