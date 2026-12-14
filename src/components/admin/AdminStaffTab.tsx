import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Shield, UserPlus, Users, UserX } from 'lucide-react';
import {
  apiAdminAssignStaff,
  apiAdminListStaff,
  apiAdminRevokeStaff,
  type AdminStaffMember,
  type StaffRole,
} from '../../lib/api';
import { ConfirmDialog } from './ConfirmDialog';

export function AdminStaffTab() {
  const [staff, setStaff] = useState<AdminStaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  const [email, setEmail] = useState('');
  const [role, setRole] = useState<StaffRole>('catalog_manager');
  const [pendingAssign, setPendingAssign] = useState<{
    email: string;
    role: StaffRole;
  } | null>(null);
  const [pendingRevoke, setPendingRevoke] = useState<AdminStaffMember | null>(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiAdminListStaff();
      setStaff(res.staff);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load staff accounts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const requestAssign = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setPendingAssign({ email: email.trim().toLowerCase(), role });
  };

  const confirmAssign = async () => {
    if (!pendingAssign) return;
    const assigned = pendingAssign;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await apiAdminAssignStaff(assigned.email, assigned.role);
      setEmail('');
      setPendingAssign(null);
      setSuccess(`Assigned staff role "${assigned.role}" to ${assigned.email}.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to assign staff role.');
    } finally {
      setBusy(false);
    }
  };

  const confirmRevoke = async () => {
    if (!pendingRevoke) return;
    const revokedUser = pendingRevoke.username;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await apiAdminRevokeStaff(pendingRevoke.userId);
      setPendingRevoke(null);
      setSuccess(`Revoked staff permissions for @${revokedUser}.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to revoke staff access.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white">
          Staff Accounts &amp; Permissions
        </h2>
        <p className="text-xs sm:text-sm text-slate-400">
          Owner-only RBAC management. Ordinary players and non-owner roles cannot modify staff permissions.
        </p>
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

      <form
        onSubmit={requestAssign}
        className="rounded-2xl border border-white/12 bg-[#0d1017]/95 p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-[#fde047]" />
          <h3 className="font-display text-xl font-bold uppercase text-white">
            Assign or Update Staff Role
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Registered Citizen email..."
            className="sm:col-span-6 min-h-[42px] rounded-xl border border-white/15 bg-[#07080b] px-3.5 text-sm text-white placeholder:text-slate-500"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as StaffRole)}
            className="sm:col-span-3 min-h-[42px] rounded-xl border border-white/15 bg-[#07080b] px-3 text-sm text-white"
          >
            <option value="catalog_manager">Catalog Manager</option>
            <option value="support_agent">Support Agent (Orders)</option>
            <option value="content_editor">Content Editor</option>
            <option value="admin">Admin (No RBAC)</option>
            <option value="owner">Owner (Full Access)</option>
          </select>
          <button
            type="submit"
            className="sm:col-span-3 min-h-[42px] rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-4 text-xs sm:text-sm font-bold text-[#07080b] cursor-pointer"
          >
            Assign Role
          </button>
        </div>
      </form>

      {loading ? (
        <div className="h-24 rounded-2xl border border-white/10 bg-[#0d1017] animate-pulse" />
      ) : staff.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0d1017] p-8 text-center space-y-2">
          <Users className="mx-auto w-8 h-8 text-slate-400" />
          <p className="text-sm font-semibold text-white">No staff assignments recorded</p>
        </div>
      ) : (
        <div className="space-y-3">
          {staff.map((m) => (
            <div
              key={m.userId}
              className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-4 ${
                m.isActive
                  ? 'border-white/12 bg-[#0d1017]/95'
                  : 'border-white/5 bg-[#0d1017]/50 opacity-65'
              }`}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-white text-sm sm:text-base">
                    @{m.username}
                  </span>
                  <span className="rounded-full border border-[#f5c518]/35 bg-[#f5c518]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#fde047]">
                    {m.staffRole}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] ${
                      m.mfaEnabled
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        : 'bg-amber-500/10 text-amber-300 border border-amber-500/30'
                    }`}
                  >
                    <Shield className="w-3 h-3" />
                    {m.mfaEnabled ? 'MFA On' : 'MFA Off'}
                  </span>
                </div>
                <p className="font-mono text-xs text-slate-400">
                  {m.email} &bull; {m.isActive ? 'Active' : 'Revoked'}
                </p>
              </div>

              {m.isActive && (
                <button
                  type="button"
                  onClick={() => setPendingRevoke(m)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-red-500/35 bg-red-500/10 px-3 text-xs font-semibold text-red-200 hover:bg-red-500/20 cursor-pointer"
                >
                  <UserX className="w-3.5 h-3.5" />
                  <span>Revoke Staff</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={pendingAssign !== null}
        title="Confirm Staff Permission Assignment?"
        description={`Grant role "${pendingAssign?.role ?? ''}" to Citizen "${pendingAssign?.email ?? ''}"? All permission changes are recorded in the audit trail.`}
        confirmLabel="Confirm Role Assignment"
        tone="warning"
        busy={busy}
        onConfirm={() => void confirmAssign()}
        onCancel={() => setPendingAssign(null)}
      />

      <ConfirmDialog
        open={pendingRevoke !== null}
        title="Revoke Staff Authorization?"
        description={`Revoke staff permissions for @${pendingRevoke?.username ?? ''}? They will immediately lose access to /admin and all /api/admin/* endpoints.`}
        confirmLabel="Revoke Access"
        tone="danger"
        busy={busy}
        onConfirm={() => void confirmRevoke()}
        onCancel={() => setPendingRevoke(null)}
      />
    </div>
  );
}
