import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, KeyRound, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  apiAdminMfaDisable,
  apiAdminMfaEnable,
  apiAdminMfaSetup,
  apiAdminMfaStatus,
  type AdminMfaStatus,
} from '../../lib/api';

interface AdminMfaTabProps {
  onSessionRefresh: () => void;
}

export function AdminMfaTab({ onSessionRefresh }: AdminMfaTabProps) {
  const [status, setStatus] = useState<AdminMfaStatus | null>(null);
  const [setupData, setSetupData] = useState<{
    secret: string;
    otpauthUri: string;
    recoveryCodes: string[];
  } | null>(null);
  const [code, setCode] = useState('');
  const [disableCode, setDisableCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async () => {
    try {
      const res = await apiAdminMfaStatus();
      setStatus(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch MFA status.');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleStartSetup = async () => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await apiAdminMfaSetup();
      setSetupData(res);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start MFA enrollment.');
    } finally {
      setBusy(false);
    }
  };

  const handleEnable = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await apiAdminMfaEnable(code);
      setSetupData(null);
      setCode('');
      setNotice('TOTP multi-factor authentication enabled for your staff account.');
      await load();
      onSessionRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification code failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDisable = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await apiAdminMfaDisable(disableCode);
      setDisableCode('');
      setNotice('TOTP multi-factor authentication disabled.');
      await load();
      onSessionRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to disable MFA.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white">
          Staff Multi-Factor Authentication (TOTP)
        </h2>
        <p className="text-xs sm:text-sm text-slate-400">
          Protect your staff privileges with an authenticator app (RFC 6238 TOTP) and encrypted one-time recovery codes.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-3.5 text-xs text-red-200">
          {error}
        </div>
      )}
      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="rounded-2xl border border-white/15 bg-[#0d1017]/95 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {status?.mfaEnabled ? (
              <ShieldCheck className="w-6 h-6 text-emerald-400" />
            ) : (
              <ShieldAlert className="w-6 h-6 text-[#fde047]" />
            )}
            <div>
              <p className="font-bold text-white text-sm sm:text-base">
                {status?.mfaEnabled ? 'MFA Active & Verified' : 'MFA Not Yet Enabled'}
              </p>
              <p className="font-mono text-xs text-slate-400">
                {status?.mfaEnabled
                  ? `Recovery codes remaining: ${status.remainingRecoveryCodes}`
                  : 'Enroll a 6-digit authenticator app for stronger admin security.'}
              </p>
            </div>
          </div>

          {!status?.mfaEnabled && !setupData && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleStartSetup()}
              className="min-h-[40px] rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-4 text-xs sm:text-sm font-bold text-[#07080b] cursor-pointer"
            >
              Set Up Authenticator
            </button>
          )}
        </div>

        {setupData && (
          <div className="pt-4 border-t border-white/10 space-y-4">
            <div className="rounded-xl border border-[#f5c518]/30 bg-[#07080b] p-4 space-y-2 text-xs">
              <p className="font-mono uppercase text-[#fde047]">
                1. Add Secret Key to Authenticator App
              </p>
              <p className="font-mono text-sm font-bold text-white break-all">
                {setupData.secret}
              </p>
              <p className="font-mono text-[11px] text-slate-400 break-all">
                {setupData.otpauthUri}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#07080b] p-4 space-y-2">
              <p className="font-mono text-xs uppercase text-slate-300">
                2. Save One-Time Recovery Codes (Shown Once)
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {setupData.recoveryCodes.map((c) => (
                  <span
                    key={c}
                    className="rounded-lg border border-white/10 bg-[#0d1017] px-2.5 py-1.5 text-center font-mono text-xs text-[#fde047]"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>

            <form onSubmit={handleEnable} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                inputMode="numeric"
                required
                placeholder="Enter 6-digit code from app"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="flex-1 min-h-[42px] rounded-xl border border-white/15 bg-[#07080b] px-3.5 text-sm font-mono text-white"
              />
              <button
                type="submit"
                disabled={busy}
                className="min-h-[42px] rounded-xl bg-emerald-500 px-5 text-xs sm:text-sm font-bold text-[#07080b] cursor-pointer"
              >
                Verify &amp; Enable MFA
              </button>
            </form>
          </div>
        )}

        {status?.mfaEnabled && (
          <form onSubmit={handleDisable} className="pt-4 border-t border-white/10 space-y-3">
            <p className="font-mono text-xs uppercase text-slate-400 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5" />
              Disable MFA (Confirmation Code Required)
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                inputMode="numeric"
                required
                placeholder="Current 6-digit TOTP code"
                value={disableCode}
                onChange={(e) => setDisableCode(e.target.value)}
                className="flex-1 min-h-[40px] rounded-xl border border-white/15 bg-[#07080b] px-3.5 text-sm font-mono text-white"
              />
              <button
                type="submit"
                disabled={busy}
                className="min-h-[40px] rounded-xl border border-red-500/40 bg-red-500/15 px-4 text-xs font-bold text-red-200 hover:bg-red-500/25 cursor-pointer"
              >
                Disable MFA
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
