import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  KeyRound,
  LayoutDashboard,
  LogIn,
  Megaphone,
  Package,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Users,
} from 'lucide-react';
import { apiAdminMfaVerify, type AdminPermission } from '../../lib/api';
import type { CitizenUser } from '../AuthModal';
import { StudioMark } from '../StudioMark';
import { AdminAuditTab } from './AdminAuditTab';
import { AdminContentTab } from './AdminContentTab';
import { AdminMfaTab } from './AdminMfaTab';
import { AdminOrdersTab } from './AdminOrdersTab';
import { AdminOverviewTab } from './AdminOverviewTab';
import { AdminProductsTab } from './AdminProductsTab';
import { AdminStaffTab } from './AdminStaffTab';

type AdminTab = 'overview' | 'products' | 'orders' | 'content' | 'staff' | 'mfa' | 'audit';

interface AdminDashboardPageProps {
  user: CitizenUser | null;
  onNavigateHome: () => void;
  onNavigateShop: () => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  onRefreshSession: () => Promise<void>;
}

export function AdminDashboardPage({
  user,
  onNavigateHome,
  onNavigateShop,
  onOpenAuth,
  onRefreshSession,
}: AdminDashboardPageProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mfaCode, setMfaCode] = useState('');
  const [mfaError, setMfaError] = useState('');
  const [mfaSubmitting, setMfaSubmitting] = useState(false);

  const hasPermission = (perm: AdminPermission): boolean =>
    Boolean(user?.permissions?.includes(perm));

  const handleMfaSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMfaSubmitting(true);
    setMfaError('');
    try {
      await apiAdminMfaVerify(mfaCode);
      setMfaCode('');
      await onRefreshSession();
    } catch (err) {
      setMfaError(err instanceof Error ? err.message : 'Invalid verification code.');
    } finally {
      setMfaSubmitting(false);
    }
  };

  // Gate 1: Unauthenticated visitors see a clean Staff Login wall (no admin data exposed)
  if (!user) {
    return (
      <section className="relative min-h-screen pt-24 pb-20 sm:pt-28 bg-[#07080b]">
        <div className="pointer-events-none absolute inset-0 bg-architectural-grid opacity-40" />
        <div className="relative z-10 mx-auto max-w-md px-4 pt-10">
          <div className="rounded-2xl border border-white/15 bg-[#0d1017] p-7 text-center space-y-4">
            <div className="mx-auto flex items-center justify-center">
              <StudioMark
                variant="lockup"
                className="h-20 w-auto"
                alt="Bort Studios official logo"
              />
            </div>
            <h1 className="font-display text-3xl font-extrabold uppercase text-white">
              Bort Studios Staff Portal
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Authentication and staff role authorization are required to access `/admin`.
            </p>
            <div className="pt-2 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-5 text-sm font-bold text-[#07080b] cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In to Staff Account</span>
              </button>
              <button
                type="button"
                onClick={onNavigateHome}
                className="min-h-[40px] rounded-xl border border-white/12 bg-white/5 px-4 text-xs font-semibold text-slate-300 cursor-pointer"
              >
                Return to Website
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Gate 2: Ordinary players strictly receive Restricted 403 UI
  if (!user.staffRole) {
    return (
      <section className="relative min-h-screen pt-24 pb-20 sm:pt-28 bg-[#07080b]">
        <div className="pointer-events-none absolute inset-0 bg-architectural-grid opacity-40" />
        <div className="relative z-10 mx-auto max-w-lg px-4 pt-10">
          <div
            role="alert"
            className="rounded-2xl border border-red-500/35 bg-[#0d1017] p-7 text-center space-y-4"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-red-500/40 bg-red-500/10 text-red-400">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <h1 className="font-display text-3xl font-extrabold uppercase text-white">
              403 &mdash; Restricted Staff Area
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Signed-in Citizen <strong>@{user.username}</strong> does not hold Bort Studios staff permissions.
            </p>
            <button
              type="button"
              onClick={onNavigateHome}
              className="min-h-[42px] rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-6 text-sm font-bold text-[#07080b] cursor-pointer"
            >
              Return to Global Era RP
            </button>
          </div>
        </div>
      </section>
    );
  }

  // Gate 3: Enrolled MFA Challenge prior to unlocking Admin data
  if (user.mfaEnabled && !user.mfaVerified) {
    return (
      <section className="relative min-h-screen pt-24 pb-20 sm:pt-28 bg-[#07080b]">
        <div className="pointer-events-none absolute inset-0 bg-architectural-grid opacity-40" />
        <div className="relative z-10 mx-auto max-w-md px-4 pt-10">
          <form
            onSubmit={handleMfaSubmit}
            className="rounded-2xl border border-[#f5c518]/35 bg-[#0d1017] p-7 space-y-4"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#f5c518]/40 bg-[#f5c518]/12 text-[#fde047]">
                <KeyRound className="w-5 h-5" />
              </span>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#fde047]">
                  Staff Two-Factor Required
                </p>
                <h1 className="font-display text-2xl font-extrabold uppercase text-white">
                  Verify Authenticator Code
                </h1>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Enter the 6-digit TOTP code from your authenticator app (or a one-time recovery code) for <strong>@{user.username}</strong>.
            </p>

            <input
              type="text"
              required
              autoFocus
              placeholder="000000 or XXXX-XXXX"
              value={mfaCode}
              onChange={(e) => setMfaCode(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#07080b] px-4 text-center font-mono text-base tracking-[0.2em] text-white"
            />

            {mfaError && (
              <p role="alert" className="text-xs text-red-300">
                {mfaError}
              </p>
            )}

            <button
              type="submit"
              disabled={mfaSubmitting}
              className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-4 text-sm font-bold text-[#07080b] cursor-pointer"
            >
              {mfaSubmitting ? 'Verifying...' : 'Unlock Staff Dashboard'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  const tabs: { id: AdminTab; label: string; icon: typeof LayoutDashboard; visible: boolean }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard, visible: true },
    {
      id: 'products',
      label: 'Products',
      icon: Package,
      visible: hasPermission('admin:read'),
    },
    {
      id: 'orders',
      label: 'Orders',
      icon: ShoppingCart,
      visible: hasPermission('orders:read'),
    },
    {
      id: 'content',
      label: 'Content',
      icon: Megaphone,
      visible: hasPermission('content:write') || hasPermission('admin:read'),
    },
    {
      id: 'staff',
      label: 'Staff RBAC',
      icon: Users,
      visible: hasPermission('staff:manage'),
    },
    { id: 'mfa', label: 'MFA Security', icon: ShieldCheck, visible: true },
    {
      id: 'audit',
      label: 'Audit Logs',
      icon: ScrollText,
      visible: hasPermission('audit:read'),
    },
  ];

  return (
    <section
      aria-label="Bort Studios Admin Dashboard"
      className="relative min-h-screen pt-24 pb-20 sm:pt-28 sm:pb-24 bg-[#07080b]"
    >
      <div className="pointer-events-none absolute inset-0 bg-architectural-grid opacity-35" />
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.16em] text-slate-400 hover:text-[#fde047] cursor-pointer mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Public Website</span>
            </button>
            <div className="flex items-center gap-3">
              <StudioMark
                variant="mark"
                className="h-9 w-9 shrink-0"
                alt="Bort Studios emblem"
              />
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-white">
                Bort Studios <span className="gold-metallic-text">Admin Control</span>
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-full border border-[#f5c518]/40 bg-[#f5c518]/12 px-3 py-1 font-mono text-xs font-bold uppercase text-[#fde047]">
              @{user.username} &bull; {user.staffRole}
            </span>
            <span
              className={`rounded-full border px-3 py-1 font-mono text-xs ${
                user.mfaEnabled
                  ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-300'
                  : 'border-amber-400/40 bg-amber-400/10 text-amber-300'
              }`}
            >
              {user.mfaEnabled ? 'MFA Verified' : 'MFA Recommended'}
            </span>
            <button
              type="button"
              onClick={onNavigateShop}
              className="min-h-[34px] rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              View Live Shop
            </button>
          </div>
        </div>

        {/* Role-Filtered Navigation Tabs */}
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Admin sections">
          {tabs
            .filter((t) => t.visible)
            .map((t) => {
              const Icon = t.icon;
              const selected = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 text-xs sm:text-sm font-semibold cursor-pointer transition-all ${
                    selected
                      ? 'bg-[#f5c518] text-[#07080b] shadow-[0_6px_20px_rgba(245,197,24,0.22)]'
                      : 'border border-white/12 bg-[#0d1017] text-slate-300 hover:border-white/25 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{t.label}</span>
                </button>
              );
            })}
        </div>

        {/* Active Panel */}
        <div className="pt-2">
          {activeTab === 'overview' && <AdminOverviewTab />}
          {activeTab === 'products' && (
            <AdminProductsTab canWrite={hasPermission('products:write')} />
          )}
          {activeTab === 'orders' && hasPermission('orders:read') && (
            <AdminOrdersTab canFulfill={hasPermission('orders:fulfill')} />
          )}
          {activeTab === 'content' && (
            <AdminContentTab canWrite={hasPermission('content:write')} />
          )}
          {activeTab === 'staff' && hasPermission('staff:manage') && <AdminStaffTab />}
          {activeTab === 'mfa' && (
            <AdminMfaTab onSessionRefresh={() => void onRefreshSession()} />
          )}
          {activeTab === 'audit' && hasPermission('audit:read') && <AdminAuditTab />}
        </div>
      </div>
    </section>
  );
}
