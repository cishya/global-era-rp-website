import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Edit3,
  PackageOpen,
  RefreshCw,
  Settings,
  ShoppingBag,
  User,
} from 'lucide-react';
import { formatCentsUsd } from '../../config/shop';
import {
  apiListOrders,
  apiUpdateProfile,
  type ApiCitizenUser,
  type ApiOrder,
  type ApiPlayerProfile,
  type PlatformChoice,
} from '../../lib/api';
import type { CitizenUser } from '../AuthModal';
import { CredentialEditModal, type CredentialEditTarget } from './CredentialEditModal';
import { PaymentStatusBadge } from './PaymentStatusBadge';

interface PurchaseHistoryPageProps {
  user: CitizenUser | null;
  profile: ApiPlayerProfile | null;
  onProfileUpdated: (profile: ApiPlayerProfile, user?: ApiCitizenUser) => void;
  onOpenOrder: (orderId: string) => void;
  onBackToShop: () => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
}

export function PurchaseHistoryPage({
  user,
  profile,
  onProfileUpdated,
  onOpenOrder,
  onBackToShop,
  onOpenAuth,
}: PurchaseHistoryPageProps) {
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editingCredential, setEditingCredential] = useState<CredentialEditTarget | null>(
    null
  );
  const [displayName, setDisplayName] = useState(
    profile?.displayName ?? user?.username ?? ''
  );
  const [externalPlatform, setExternalPlatform] = useState<PlatformChoice>(
    profile?.externalPlatform ?? user?.platform ?? 'Mobile / PC'
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState('');
  const [profileError, setProfileError] = useState('');

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setExternalPlatform(profile.externalPlatform ?? user?.platform ?? 'Mobile / PC');
    } else if (user) {
      setDisplayName(user.username);
      setExternalPlatform(user.platform);
    } else {
      setIsEditingProfile(false);
      setEditingCredential(null);
    }
  }, [profile, user]);

  const loadHistory = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiListOrders();
      setOrders(res.orders);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load purchase history.'
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    setProfileNotice('');
    setProfileError('');
    try {
      const res = await apiUpdateProfile({
        displayName: displayName.trim(),
        externalPlatform,
      });
      onProfileUpdated(res.profile, res.user);
      setProfileNotice('Profile settings saved cleanly.');
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : 'Failed to save profile settings.'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const resetUnsavedFields = () => {
    setDisplayName(profile?.displayName ?? user?.username ?? '');
    setExternalPlatform(profile?.externalPlatform ?? user?.platform ?? 'Mobile / PC');
    setProfileError('');
  };

  return (
    <section
      aria-label="Citizen Profile and Purchase History"
      className="relative min-h-screen pt-24 pb-20 sm:pt-28 sm:pb-24 bg-[#07080b]"
    >
      <div className="pointer-events-none absolute inset-0 bg-architectural-grid opacity-40" />
      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onBackToShop}
          className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-slate-400 hover:text-[#fde047] cursor-pointer mb-5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Web Shop</span>
        </button>

        <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-white">
          Citizen <span className="gold-metallic-text">Profile & Orders</span>
        </h1>

        {!user ? (
          <div className="mt-8 rounded-2xl border border-white/10 bg-[#0d1017] p-8 sm:p-12 text-center max-w-xl mx-auto">
            <User className="mx-auto w-9 h-9 text-[#fde047]" />
            <h2 className="mt-4 font-display text-3xl font-bold uppercase text-white">
              Sign In Required
            </h2>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              Log in or register a Citizen account to manage your profile settings, linked in-game account ID, and inspect your private purchase history.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="min-h-[44px] rounded-xl border border-white/15 bg-white/[0.04] px-6 text-sm font-semibold text-white cursor-pointer"
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="min-h-[44px] rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-6 text-sm font-bold text-[#07080b] cursor-pointer"
              >
                Sign Up
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Citizen Profile Credentials & Settings */}
            <div className="lg:col-span-5">
              {!isEditingProfile ? (
                <div className="rounded-2xl border border-white/15 bg-[#0d1017]/95 p-5 sm:p-6 space-y-4">
                  <div className="flex items-center gap-2.5">
                    <Settings className="w-5 h-5 text-[#fde047]" />
                    <h2 className="font-display text-2xl font-bold uppercase text-white">
                      Profile Settings
                    </h2>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">
                    Review your Citizen profile details or select Change Profile Settings to update display name, in-game ID, email, or platform.
                  </p>

                  <div className="rounded-xl border border-white/10 bg-[#07080b]/80 divide-y divide-white/[0.07]">
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                        Display Name
                      </span>
                      <span className="text-sm font-semibold text-white truncate">
                        {profile?.displayName ?? user.username}
                      </span>
                    </div>
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                        In-Game Account ID
                      </span>
                      <span className="font-mono text-xs font-semibold text-[#fde047] truncate">
                        {profile?.externalPlayerId ?? 'Not set'}
                      </span>
                    </div>
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                        Email
                      </span>
                      <span className="text-xs sm:text-sm text-slate-200 truncate">
                        {user.email}
                      </span>
                    </div>
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                        Primary Game Platform
                      </span>
                      <span className="text-xs sm:text-sm text-slate-200 truncate">
                        {profile?.externalPlatform ?? user.platform}
                      </span>
                    </div>
                  </div>

                  {profileNotice && (
                    <p className="flex items-center gap-1.5 text-xs text-emerald-300">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{profileNotice}</span>
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      resetUnsavedFields();
                      setProfileNotice('');
                      setIsEditingProfile(true);
                    }}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-4 text-sm font-bold text-[#07080b] hover:brightness-105 cursor-pointer"
                  >
                    <Settings className="w-4 h-4" />
                    <span>Change Profile Settings</span>
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleSaveProfile}
                  className="rounded-2xl border border-white/15 bg-[#0d1017]/95 p-5 sm:p-6 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Settings className="w-5 h-5 text-[#fde047]" />
                      <h2 className="font-display text-2xl font-bold uppercase text-white">
                        Profile Settings
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        resetUnsavedFields();
                        setIsEditingProfile(false);
                      }}
                      className="text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
                    >
                      Close
                    </button>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">
                    Display Name and Primary Game Platform save directly. Changing In-Game Account ID or Email requires extra verification steps.
                  </p>

                  {/* 1. Display Name (direct edit) */}
                  <div>
                    <label
                      htmlFor="profile-display-name"
                      className="block font-mono text-[11px] uppercase tracking-wider text-slate-300 mb-1"
                    >
                      Display Name
                    </label>
                    <input
                      id="profile-display-name"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl border border-white/15 bg-[#07080b] px-3.5 py-2 text-sm text-white focus:border-[#f5c518] focus:outline-none"
                    />
                  </div>

                  {/* 2. In-Game Account ID (Edit via extra steps) */}
                  <div>
                    <span className="block font-mono text-[11px] uppercase tracking-wider text-slate-300 mb-1">
                      In-Game Account ID
                    </span>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 min-h-[42px] flex items-center rounded-xl border border-white/15 bg-[#07080b]/85 px-3.5 py-2 font-mono text-sm text-slate-200 truncate">
                        {profile?.externalPlayerId ?? 'Not set'}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileError('');
                          setEditingCredential('playerId');
                        }}
                        className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl border border-[#f5c518]/35 bg-[#f5c518]/10 px-3.5 text-xs font-semibold text-[#fde047] hover:bg-[#f5c518]/20 cursor-pointer transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    </div>
                  </div>

                  {/* 3. Email (Edit via extra steps) */}
                  <div>
                    <span className="block font-mono text-[11px] uppercase tracking-wider text-slate-300 mb-1">
                      Email
                    </span>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 min-h-[42px] flex items-center rounded-xl border border-white/15 bg-[#07080b]/85 px-3.5 py-2 text-sm text-slate-200 truncate">
                        {user.email}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileError('');
                          setEditingCredential('email');
                        }}
                        className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl border border-[#f5c518]/35 bg-[#f5c518]/10 px-3.5 text-xs font-semibold text-[#fde047] hover:bg-[#f5c518]/20 cursor-pointer transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    </div>
                  </div>

                  {/* 4. Primary Game Platform (direct edit) */}
                  <div>
                    <label
                      htmlFor="profile-platform"
                      className="block font-mono text-[11px] uppercase tracking-wider text-slate-300 mb-1"
                    >
                      Primary Game Platform
                    </label>
                    <select
                      id="profile-platform"
                      value={externalPlatform}
                      onChange={(e) =>
                        setExternalPlatform(e.target.value as PlatformChoice)
                      }
                      className="w-full min-h-[42px] rounded-xl border border-white/15 bg-[#07080b] px-3.5 py-2 text-sm text-white focus:border-[#f5c518] focus:outline-none"
                    >
                      <option value="Mobile / PC">Mobile / PC</option>
                      <option value="Mobile">Mobile</option>
                      <option value="PC">PC</option>
                    </select>
                  </div>

                  {profileError && (
                    <p className="text-xs text-red-300">{profileError}</p>
                  )}
                  {profileNotice && (
                    <p className="flex items-center gap-1.5 text-xs text-emerald-300">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{profileNotice}</span>
                    </p>
                  )}

                  <div className="flex items-center gap-2.5 pt-1">
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="flex-1 min-h-[44px] rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-4 text-sm font-bold text-[#07080b] hover:brightness-105 cursor-pointer disabled:opacity-60"
                    >
                      {savingProfile ? 'Saving...' : 'Save Profile Settings'}
                    </button>
                    <button
                      type="button"
                      disabled={savingProfile}
                      onClick={() => {
                        resetUnsavedFields();
                        setIsEditingProfile(false);
                      }}
                      className="min-h-[44px] rounded-xl border border-white/15 bg-white/[0.04] px-4 text-xs sm:text-sm font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Right: Private Player Purchase History */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold uppercase text-white">
                  Purchase History ({orders.length})
                </h2>
                <button
                  type="button"
                  onClick={() => void loadHistory()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh</span>
                </button>
              </div>

              {loading ? (
                <div className="space-y-3 animate-pulse">
                  {[1, 2].map((n) => (
                    <div
                      key={n}
                      className="h-28 rounded-2xl border border-white/10 bg-[#0d1017]"
                    />
                  ))}
                </div>
              ) : error ? (
                <div className="rounded-2xl border border-red-500/35 bg-[#0d1017] p-6 text-center space-y-3">
                  <AlertTriangle className="mx-auto w-7 h-7 text-red-400" />
                  <p className="text-sm text-red-200">{error}</p>
                </div>
              ) : orders.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-[#0d1017] p-8 text-center space-y-3">
                  <PackageOpen className="mx-auto w-8 h-8 text-slate-400" />
                  <h3 className="font-display text-2xl font-bold uppercase text-white">
                    No Orders Yet
                  </h3>
                  <p className="text-sm text-slate-400">
                    Your checkout preview and confirmed orders will appear here.
                  </p>
                  <button
                    type="button"
                    onClick={onBackToShop}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-5 text-xs sm:text-sm font-bold text-[#07080b] cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Browse Web Shop</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {orders.map((ord) => (
                    <div
                      key={ord.id}
                      className="rounded-2xl border border-white/12 bg-[#0d1017]/95 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-white/25 transition-colors"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono text-sm font-bold text-white">
                            #{ord.id.replace(/^ord_/, '')}
                          </span>
                          <PaymentStatusBadge status={ord.paymentStatus} compact />
                        </div>
                        <p className="text-xs text-slate-300">
                          {ord.items
                            .map((i) => `${i.quantity}x ${i.productName}`)
                            .join(', ')}
                        </p>
                        <p className="font-mono text-[11px] text-slate-400">
                          {new Date(ord.createdAt).toLocaleString()} &bull; Provider:{' '}
                          {ord.paymentProvider}
                        </p>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                        <span className="font-mono text-lg font-bold text-[#fde047]">
                          {formatCentsUsd(ord.subtotalCents)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenOrder(ord.id)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#f5c518]/35 bg-[#f5c518]/10 px-3.5 text-xs font-semibold text-[#fde047] hover:bg-[#f5c518]/20 cursor-pointer"
                        >
                          <span>Details</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {user && (
        <CredentialEditModal
          target={editingCredential}
          currentValue={
            editingCredential === 'email'
              ? user.email
              : profile?.externalPlayerId ?? ''
          }
          onClose={() => setEditingCredential(null)}
          onCompleted={({ user: nextUser, profile: nextProfile, notice }) => {
            onProfileUpdated(nextProfile, nextUser);
            setProfileError('');
            setProfileNotice(notice);
            setEditingCredential(null);
          }}
        />
      )}
    </section>
  );
}
