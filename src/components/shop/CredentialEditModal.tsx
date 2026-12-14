import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, KeyRound, Mail, ShieldAlert, UserCheck, X } from 'lucide-react';
import {
  apiChangeProfileEmail,
  apiChangeProfilePlayerId,
  apiVerifyProfilePassword,
  type ApiCitizenUser,
  type ApiPlayerProfile,
} from '../../lib/api';

export type CredentialEditTarget = 'playerId' | 'email';

interface CredentialEditModalProps {
  target: CredentialEditTarget | null;
  currentValue: string;
  onClose: () => void;
  onCompleted: (result: {
    user: ApiCitizenUser;
    profile: ApiPlayerProfile;
    notice: string;
  }) => void;
}

/**
 * Multi-step verification dialog for changing sensitive profile credentials
 * (In-Game Account ID or Email Address).
 */
export function CredentialEditModal({
  target,
  currentValue,
  onClose,
  onCompleted,
}: CredentialEditModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [currentPassword, setCurrentPassword] = useState('');
  const [verificationToken, setVerificationToken] = useState('');
  const [newValue, setNewValue] = useState('');
  const [confirmValue, setConfirmValue] = useState('');
  const [ackChecked, setAckChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!target) return;
    setStep(1);
    setCurrentPassword('');
    setVerificationToken('');
    setNewValue('');
    setConfirmValue('');
    setAckChecked(false);
    setBusy(false);
    setError('');
  }, [target]);

  useEffect(() => {
    if (!target) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [target, busy, onClose]);

  if (!target) return null;

  const isPlayerId = target === 'playerId';
  const label = isPlayerId ? 'In-Game Account ID' : 'Email Address';

  const handleStep1Submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      setError('Enter your current password to verify your identity.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await apiVerifyProfilePassword({
        currentPassword,
        target,
      });
      setVerificationToken(res.verificationToken);
      setCurrentPassword('');
      setStep(2);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Password verification failed.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleStep2Submit = (e: FormEvent) => {
    e.preventDefault();
    const cleanNew = isPlayerId ? newValue.trim() : newValue.trim().toLowerCase();
    const cleanConfirm = isPlayerId
      ? confirmValue.trim()
      : confirmValue.trim().toLowerCase();

    if (isPlayerId) {
      if (
        cleanNew.length < 3 ||
        cleanNew.length > 64 ||
        !/^[A-Za-z0-9_.:#-]+$/.test(cleanNew)
      ) {
        setError(
          'In-game account ID must be 3–64 characters using letters, numbers, and _ . : # -.'
        );
        return;
      }
      if (cleanNew === currentValue.trim()) {
        setError('New in-game account ID must differ from your current ID.');
        return;
      }
    } else {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanNew)) {
        setError('Please enter a valid new email address.');
        return;
      }
      if (cleanNew === currentValue.trim().toLowerCase()) {
        setError('New email must differ from your current email address.');
        return;
      }
    }

    if (cleanNew !== cleanConfirm) {
      setError(`Both ${label.toLowerCase()} fields must match.`);
      return;
    }

    setError('');
    setNewValue(cleanNew);
    setConfirmValue(cleanConfirm);
    setAckChecked(false);
    setStep(3);
  };

  const handleStep3Submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ackChecked) {
      setError('Please check the confirmation box before applying this change.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (isPlayerId) {
        const res = await apiChangeProfilePlayerId({
          verificationToken,
          newExternalPlayerId: newValue,
          confirmExternalPlayerId: confirmValue,
          confirmed: true,
        });
        onCompleted({
          user: res.user,
          profile: res.profile,
          notice: 'In-game account ID updated cleanly.',
        });
      } else {
        const res = await apiChangeProfileEmail({
          verificationToken,
          newEmail: newValue,
          confirmEmail: confirmValue,
          confirmed: true,
        });
        onCompleted({
          user: res.user,
          profile: res.profile,
          notice: 'Account email updated cleanly.',
        });
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : `Unable to update ${label.toLowerCase()}.`
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="credential-edit-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0d1017] p-6 sm:p-7 shadow-[0_28px_80px_rgba(0,0,0,0.9)] relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#f5c518] via-slate-300 to-transparent" />

        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          aria-label="Close verification dialog"
          className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Step Indicator */}
        <div className="flex items-center gap-2 pr-10 mb-4">
          {[1, 2, 3].map((num) => (
            <div key={num} className="flex items-center gap-2 flex-1">
              <span
                className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold ${
                  step === num
                    ? 'bg-[#f5c518] text-[#07080b]'
                    : step > num
                    ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300'
                    : 'bg-white/5 border border-white/15 text-slate-400'
                }`}
              >
                {num}
              </span>
              <div
                className={`h-[2px] flex-1 rounded-full ${
                  step > num ? 'bg-emerald-500/50' : 'bg-white/10'
                } ${num === 3 ? 'hidden' : ''}`}
              />
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 text-[#fde047] font-mono text-[11px] uppercase tracking-[0.16em]">
          {step === 1 ? (
            <KeyRound className="w-3.5 h-3.5" />
          ) : step === 2 ? (
            isPlayerId ? (
              <UserCheck className="w-3.5 h-3.5" />
            ) : (
              <Mail className="w-3.5 h-3.5" />
            )
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5" />
          )}
          <span>Step {step} of 3 &bull; Security Verification</span>
        </div>

        <h3
          id="credential-edit-title"
          className="mt-1.5 font-display text-2xl sm:text-3xl font-extrabold uppercase text-white"
        >
          Edit {label}
        </h3>

        {step === 1 && (
          <form onSubmit={handleStep1Submit} className="mt-4 space-y-4">
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Verify your current Citizen account password before changing your{' '}
              <span className="text-white font-semibold">{label.toLowerCase()}</span>.
            </p>

            <div className="rounded-xl border border-white/10 bg-[#07080b]/80 px-3.5 py-2.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Current {label}
              </p>
              <p className="mt-0.5 font-mono text-sm text-white break-all">
                {currentValue || 'Not set'}
              </p>
            </div>

            <div>
              <label
                htmlFor="cred-current-password"
                className="block font-mono text-[11px] uppercase tracking-wider text-slate-300 mb-1"
              >
                Current Password
              </label>
              <input
                id="cred-current-password"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full min-h-[42px] rounded-xl border border-white/15 bg-[#07080b] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#f5c518] focus:outline-none"
              />
            </div>

            {error && (
              <p className="flex items-start gap-2 text-xs text-amber-300">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </p>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={onClose}
                className="min-h-[42px] rounded-xl border border-white/15 bg-white/5 px-4 text-xs sm:text-sm font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-5 text-xs sm:text-sm font-bold text-[#07080b] hover:brightness-105 cursor-pointer disabled:opacity-60"
              >
                <span>{busy ? 'Verifying...' : 'Verify & Continue'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleStep2Submit} className="mt-4 space-y-4">
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Enter and re-type your new{' '}
              <span className="text-white font-semibold">{label.toLowerCase()}</span> to prevent mistakes.
            </p>

            <div>
              <label
                htmlFor="cred-new-value"
                className="block font-mono text-[11px] uppercase tracking-wider text-slate-300 mb-1"
              >
                New {label}
              </label>
              <input
                id="cred-new-value"
                type={isPlayerId ? 'text' : 'email'}
                maxLength={isPlayerId ? 64 : 254}
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                placeholder={isPlayerId ? 'e.g. GE-48291' : 'new-email@example.com'}
                className="w-full min-h-[42px] rounded-xl border border-white/15 bg-[#07080b] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#f5c518] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="cred-confirm-value"
                className="block font-mono text-[11px] uppercase tracking-wider text-slate-300 mb-1"
              >
                Confirm New {label}
              </label>
              <input
                id="cred-confirm-value"
                type={isPlayerId ? 'text' : 'email'}
                maxLength={isPlayerId ? 64 : 254}
                value={confirmValue}
                onChange={(e) => setConfirmValue(e.target.value)}
                placeholder={isPlayerId ? 'Re-enter new ID' : 'Re-enter new email'}
                className="w-full min-h-[42px] rounded-xl border border-white/15 bg-[#07080b] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#f5c518] focus:outline-none"
              />
            </div>

            {error && (
              <p className="flex items-start gap-2 text-xs text-amber-300">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </p>
            )}

            <div className="flex items-center justify-between gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setStep(1);
                }}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 text-xs sm:text-sm font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <button
                type="submit"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-5 text-xs sm:text-sm font-bold text-[#07080b] hover:brightness-105 cursor-pointer"
              >
                <span>Review Change</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}

        {step === 3 && (
          <form onSubmit={handleStep3Submit} className="mt-4 space-y-4">
            <div className="rounded-xl border border-white/10 bg-[#07080b]/85 p-4 space-y-2.5 text-xs">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Previous {label}
                </p>
                <p className="font-mono text-slate-300 break-all">
                  {currentValue || 'Not set'}
                </p>
              </div>
              <div className="border-t border-white/10 pt-2">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#fde047]">
                  Updated {label}
                </p>
                <p className="font-mono text-sm font-bold text-white break-all">
                  {newValue}
                </p>
              </div>
            </div>

            <label className="flex items-start gap-2.5 rounded-xl border border-[#f5c518]/25 bg-[#f5c518]/[0.06] p-3 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={ackChecked}
                onChange={(e) => setAckChecked(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#f5c518] cursor-pointer"
              />
              <span>
                {isPlayerId
                  ? 'I understand my linked in-game account ID will update immediately for pending and future Web Shop deliveries.'
                  : 'I understand my sign-in email address will change immediately and I will use this new email on future logins.'}
              </span>
            </label>

            {error && (
              <p className="flex items-start gap-2 text-xs text-amber-300">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </p>
            )}

            <div className="flex items-center justify-between gap-2.5 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setError('');
                  setStep(2);
                }}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 text-xs sm:text-sm font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-5 text-xs sm:text-sm font-bold text-[#07080b] hover:brightness-105 cursor-pointer disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{busy ? 'Updating...' : `Confirm & Save ${isPlayerId ? 'ID' : 'Email'}`}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
