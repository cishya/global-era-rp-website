import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Info, ShieldAlert, X } from 'lucide-react';
import { SITE_CONFIG } from '../config/site';
import { useLanguage } from '../context/LanguageContext';
import { SocialIcon } from './Icons';

export interface CitizenUser {
  username: string;
  email: string;
  platform: 'Mobile' | 'PC' | 'Mobile / PC';
}

interface AuthModalProps {
  open: boolean;
  initialMode: 'login' | 'signup';
  onClose: () => void;
  onAuthenticated: (user: CitizenUser) => void;
}

const ACCOUNTS_KEY = 'ge_rp_accounts';

export function AuthModal({
  open,
  initialMode,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const { t } = useLanguage();
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [platform, setPlatform] = useState<CitizenUser['platform']>('Mobile / PC');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successUser, setSuccessUser] = useState<CitizenUser | null>(null);

  const discord = SITE_CONFIG.socials.find((s) => s.id === 'discord')!;

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError('');
      setSuccessUser(null);
    }
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = username.trim();

    if (mode === 'signup' && cleanUsername.length < 2) {
      setError('Please enter a username (at least 2 characters).');
      return;
    }
    if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setError('');

    try {
      const raw = localStorage.getItem(ACCOUNTS_KEY);
      const saved: Record<string, { username: string; email: string; platform: CitizenUser['platform']; password: string }> =
        raw ? JSON.parse(raw) : {};

      if (mode === 'login') {
        const existing = saved[cleanEmail];
        if (!existing || existing.password !== password) {
          setError('Invalid email or password, or create a new Pre-Beta account in Sign Up.');
          return;
        }
        const user: CitizenUser = {
          username: existing.username,
          email: existing.email,
          platform: existing.platform,
        };
        onAuthenticated(user);
        setSuccessUser(user);
        return;
      }

      const newUser: CitizenUser = {
        username: cleanUsername,
        email: cleanEmail,
        platform,
      };
      saved[cleanEmail] = { ...newUser, password };
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(saved));
      onAuthenticated(newUser);
      setSuccessUser(newUser);
    } catch {
      const fallbackUser: CitizenUser = {
        username: cleanUsername || cleanEmail.split('@')[0],
        email: cleanEmail,
        platform,
      };
      onAuthenticated(fallbackUser);
      setSuccessUser(fallbackUser);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0d1017] p-6 sm:p-7 shadow-[0_28px_80px_rgba(0,0,0,0.9)] relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#f5c518] via-slate-300 to-transparent" />

        <button
          type="button"
          onClick={onClose}
          aria-label={t.auth.closeBtn}
          className="absolute top-4 right-4 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {!successUser ? (
          <>
            <div className="inline-flex rounded-xl border border-white/10 bg-[#07080b] p-1 mb-5">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`rounded-lg px-4 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-[#f5c518] text-[#07080b]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {t.auth.loginTab}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError('');
                }}
                className={`rounded-lg px-4 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-[#f5c518] text-[#07080b]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {t.auth.signupTab}
              </button>
            </div>

            <h3
              id="auth-modal-title"
              className="font-display text-3xl font-extrabold uppercase text-white"
            >
              {mode === 'login' ? t.auth.loginTitle : t.auth.signupTitle}
            </h3>
            <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">
              {t.auth.subtitle}
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
              {mode === 'signup' && (
                <div>
                  <label
                    htmlFor="auth-username"
                    className="block font-mono text-[11px] uppercase tracking-wider text-slate-300 mb-1"
                  >
                    {t.auth.usernameLabel}
                  </label>
                  <input
                    id="auth-username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={t.auth.usernamePlaceholder}
                    className="w-full min-h-[42px] rounded-xl border border-white/15 bg-[#07080b] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#f5c518] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block font-mono text-[11px] uppercase tracking-wider text-slate-300 mb-1"
                >
                  {t.auth.emailLabel}
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.auth.emailPlaceholder}
                  className="w-full min-h-[42px] rounded-xl border border-white/15 bg-[#07080b] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#f5c518] focus:outline-none"
                />
              </div>

              {mode === 'signup' && (
                <div>
                  <label
                    htmlFor="auth-platform"
                    className="block font-mono text-[11px] uppercase tracking-wider text-slate-300 mb-1"
                  >
                    {t.auth.platformLabel}
                  </label>
                  <select
                    id="auth-platform"
                    value={platform}
                    onChange={(e) =>
                      setPlatform(e.target.value as CitizenUser['platform'])
                    }
                    className="w-full min-h-[42px] rounded-xl border border-white/15 bg-[#07080b] px-3.5 py-2 text-sm text-white focus:border-[#f5c518] focus:outline-none"
                  >
                    <option value="Mobile / PC">Mobile / PC</option>
                    <option value="Mobile">Mobile</option>
                    <option value="PC">PC</option>
                  </select>
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-password"
                  className="block font-mono text-[11px] uppercase tracking-wider text-slate-300 mb-1"
                >
                  {t.auth.passwordLabel}
                </label>
                <input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.auth.passwordPlaceholder}
                  className="w-full min-h-[42px] rounded-xl border border-white/15 bg-[#07080b] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#f5c518] focus:outline-none"
                />
              </div>

              {error && (
                <p className="flex items-start gap-2 text-xs text-amber-300 pt-1">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </p>
              )}

              <button
                type="submit"
                className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-4 py-2.5 text-sm font-bold text-[#07080b] hover:brightness-105 cursor-pointer transition-all"
              >
                {mode === 'login' ? t.auth.loginSubmit : t.auth.signupSubmit}
              </button>
            </form>

            <div className="mt-4 pt-4 border-t border-white/10 space-y-3">
              <a
                href={discord.url}
                target="_blank"
                rel="noreferrer"
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:border-[#5865F2]/60 hover:bg-[#5865F2]/15 transition-colors"
              >
                <SocialIcon platform="discord" className="w-4 h-4 text-[#7C88FF]" />
                <span>{t.auth.discordAlt}</span>
              </a>

              <p className="flex items-start gap-2 text-[11px] text-slate-400 leading-relaxed">
                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-500" />
                <span>{t.auth.preLaunchNote}</span>
              </p>
            </div>
          </>
        ) : (
          <div className="py-4 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-emerald-500/35 bg-emerald-500/15 text-emerald-300">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <span className="font-mono text-[11px] uppercase tracking-widest text-[#fde047]">
                @{successUser.username} &bull; {successUser.platform}
              </span>
              <h3
                id="auth-modal-title"
                className="mt-1 font-display text-3xl font-extrabold uppercase text-white"
              >
                {t.auth.welcomeTitle}
              </h3>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                {t.auth.welcomeBody}
              </p>
            </div>

            <div className="pt-2 flex flex-col gap-2.5">
              <a
                href={discord.url}
                target="_blank"
                rel="noreferrer"
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#5865F2] hover:bg-[#4752C4] px-4 py-2.5 text-sm font-bold text-white transition-colors"
              >
                <SocialIcon platform="discord" className="w-4 h-4" />
                <span>{t.hero.joinDiscord}</span>
              </a>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] rounded-xl border border-white/12 bg-white/5 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-white/10 cursor-pointer transition-colors"
              >
                {t.auth.closeBtn}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
