import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Globe,
  LogIn,
  LogOut,
  Menu,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { SITE_CONFIG } from '../config/site';
import { useLanguage } from '../context/LanguageContext';
import { LANGUAGES } from '../i18n/translations';
import type { CitizenUser } from './AuthModal';
import { BrandMark } from './BrandMark';

interface NavbarProps {
  user: CitizenUser | null;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  onSignOut: () => void;
}

export function Navbar({ user, onOpenAuth, onSignOut }: NavbarProps) {
  const { lang, setLang, t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState<string>('overview');

  const langMenuRef = useRef<HTMLDivElement | null>(null);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);

  const navLinks = [
    { id: 'overview', label: t.nav.overview, href: '#overview' },
    { id: 'trailer', label: t.nav.trailer, href: '#trailer' },
    { id: 'pillars', label: t.nav.world, href: '#pillars' },
    { id: 'devblog', label: t.nav.devBlog, href: '#devblog' },
    { id: 'beta', label: t.nav.betaTest, href: '#beta' },
    { id: 'rules', label: t.nav.rules, href: '#rules' },
    { id: 'channels', label: t.nav.channels, href: '#channels' },
  ];

  const currentLang = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];

  useEffect(() => {
    const onScroll = () => {
      const y =
        window.scrollY ||
        document.documentElement.scrollTop ||
        document.body.scrollTop ||
        0;
      setScrolled(y > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('scroll', onScroll);
    };
  }, []);

  useEffect(() => {
    const ids = ['overview', 'trailer', 'pillars', 'devblog', 'beta', 'rules', 'channels'];
    const sections = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-30% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!mobileOpen && !langOpen && !accountOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        setLangOpen(false);
        setAccountOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (langOpen && langMenuRef.current && !langMenuRef.current.contains(target)) {
        setLangOpen(false);
      }
      if (
        accountOpen &&
        accountMenuRef.current &&
        !accountMenuRef.current.contains(target)
      ) {
        setAccountOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onClickOutside);
    };
  }, [mobileOpen, langOpen, accountOpen]);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled || mobileOpen
          ? 'bg-[#07080b]/95 backdrop-blur-xl border-b border-white/10 shadow-[0_12px_36px_rgba(0,0,0,0.55)]'
          : 'bg-gradient-to-b from-[#07080b]/85 via-[#07080b]/45 to-transparent border-b border-transparent'
      }`}
    >
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        <div className="flex h-16 sm:h-20 items-center justify-between gap-2 sm:gap-3">
          {/* Brand Lockup */}
          <a
            href="#overview"
            onClick={() => {
              setMobileOpen(false);
              setLangOpen(false);
              setAccountOpen(false);
            }}
            className="shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f5c518] rounded-lg"
            aria-label="Global Era Roleplay home"
          >
            <BrandMark size="sm" />
          </a>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-5" aria-label="Primary navigation">
            {navLinks.map((item) => {
              const isActive = activeId === item.id;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  className={`text-sm font-medium whitespace-nowrap transition-colors relative py-1 after:absolute after:bottom-0 after:left-0 after:h-[2px] after:bg-[#f5c518] after:transition-all ${
                    isActive
                      ? 'text-white after:w-full'
                      : 'text-slate-300 hover:text-white after:w-0 hover:after:w-full'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Right Controls: Language Switcher + Account (Mobile & Desktop) + Mobile Menu */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Language Choice Button — visible on BOTH Mobile and Desktop */}
            <div className="relative" ref={langMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setLangOpen((prev) => !prev);
                  setAccountOpen(false);
                }}
                aria-expanded={langOpen}
                aria-haspopup="listbox"
                aria-label={t.nav.languageLabel}
                className="inline-flex h-9 sm:h-10 items-center gap-1 sm:gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-2 sm:px-3 text-xs font-semibold text-slate-200 hover:border-white/25 hover:text-white cursor-pointer transition-colors"
              >
                <Globe className="w-3.5 h-3.5 text-[#fde047] shrink-0" />
                <span>{currentLang.shortLabel}</span>
                <ChevronDown
                  className={`w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400 transition-transform ${
                    langOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {langOpen && (
                <div
                  role="listbox"
                  aria-label={t.nav.languageLabel}
                  className="absolute right-0 mt-2 w-44 rounded-xl border border-white/12 bg-[#0d1017]/98 backdrop-blur-xl p-1.5 shadow-[0_16px_48px_rgba(0,0,0,0.85)] z-50"
                >
                  {LANGUAGES.map((item) => {
                    const selected = item.code === lang;
                    return (
                      <button
                        key={item.code}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          setLang(item.code);
                          setLangOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium cursor-pointer transition-colors ${
                          selected
                            ? 'bg-[#f5c518]/15 text-[#fde047] font-semibold'
                            : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                        }`}
                      >
                        <span>{item.nativeName}</span>
                        <span className="font-mono text-[10px] opacity-75">
                          {item.shortLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Account Option Dropdown (Sign In / Sign Up) — visible on BOTH Mobile and Desktop */}
            <div className="relative" ref={accountMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setAccountOpen((prev) => !prev);
                  setLangOpen(false);
                }}
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                aria-label={user ? `@${user.username}` : t.nav.account}
                className={`inline-flex h-9 sm:h-10 items-center gap-1.5 rounded-lg px-2.5 sm:px-3.5 text-xs sm:text-sm font-semibold cursor-pointer transition-all ${
                  user
                    ? 'border border-[#f5c518]/40 bg-[#f5c518]/12 text-[#fde047]'
                    : 'border border-[#f5c518]/35 bg-[#f5c518]/10 text-[#fde047] hover:bg-[#f5c518]/18'
                }`}
              >
                <User className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline max-w-[100px] truncate">
                  {user ? `@${user.username}` : t.nav.account}
                </span>
                <ChevronDown
                  className={`hidden sm:inline w-3.5 h-3.5 transition-transform ${
                    accountOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {accountOpen && (
                <div
                  role="menu"
                  aria-label={t.nav.account}
                  className="absolute right-0 mt-2 w-60 rounded-xl border border-white/12 bg-[#0d1017]/98 backdrop-blur-xl p-2 shadow-[0_18px_54px_rgba(0,0,0,0.88)] z-50"
                >
                  {!user ? (
                    <>
                      <div className="px-2.5 py-1.5 border-b border-white/[0.08] mb-1.5">
                        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400">
                          {t.nav.citizenPortal}
                        </p>
                      </div>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAccountOpen(false);
                          setMobileOpen(false);
                          onOpenAuth('login');
                        }}
                        className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left hover:bg-white/[0.06] cursor-pointer transition-colors group"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-200 group-hover:border-[#f5c518]/40 group-hover:text-[#fde047]">
                          <LogIn className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-white">
                            {t.nav.logIn}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {t.nav.signInDesc}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAccountOpen(false);
                          setMobileOpen(false);
                          onOpenAuth('signup');
                        }}
                        className="mt-1 flex w-full items-center gap-3 rounded-lg bg-[#f5c518]/12 border border-[#f5c518]/30 px-2.5 py-2.5 text-left hover:bg-[#f5c518]/20 cursor-pointer transition-colors group"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#f5c518] text-[#07080b]">
                          <UserPlus className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-[#fde047]">
                            {t.nav.signUp}
                          </p>
                          <p className="text-[11px] text-slate-300 truncate">
                            {t.nav.signUpDesc}
                          </p>
                        </div>
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="px-2.5 py-2 border-b border-white/[0.08] mb-1.5">
                        <p className="text-sm font-bold text-white truncate">
                          @{user.username}
                        </p>
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[#fde047]">
                          {user.platform} &bull; {t.auth.signedInLabel}
                        </p>
                      </div>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAccountOpen(false);
                          onSignOut();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs sm:text-sm font-semibold text-slate-200 hover:bg-white/[0.06] hover:text-white cursor-pointer transition-colors"
                      >
                        <LogOut className="w-4 h-4 text-slate-400" />
                        <span>{t.nav.signOut}</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Mobile/Tablet Drawer Toggle */}
            <button
              type="button"
              onClick={() => {
                setMobileOpen((prev) => !prev);
                setLangOpen(false);
                setAccountOpen(false);
              }}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation"
              aria-label={mobileOpen ? t.nav.closeMenu : t.nav.openMenu}
              className="inline-flex lg:hidden h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-200 hover:bg-white/10 transition-colors"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          id="mobile-navigation"
          className="lg:hidden border-t border-white/10 bg-[#07080b]/98 backdrop-blur-xl px-4 pb-6 pt-4"
        >
          <div className="mb-4 flex items-center justify-between rounded-xl border border-[#f5c518]/25 bg-[#f5c518]/10 px-3.5 py-2.5">
            <span className="font-mono text-xs font-semibold tracking-wider text-[#fde047]">
              {t.hero.betaPill}
            </span>
            <span className="font-mono text-[11px] text-slate-300">
              {SITE_CONFIG.beta.platform}
            </span>
          </div>

          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex min-h-[44px] items-center rounded-lg px-3 text-base font-medium transition-colors ${
                  activeId === item.id
                    ? 'bg-white/[0.06] text-[#fde047]'
                    : 'text-slate-200 hover:bg-white/5 hover:text-[#fde047]'
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="mt-4 pt-4 border-t border-white/10">
            {!user ? (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth('login');
                  }}
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-3 text-sm font-semibold text-white cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{t.nav.logIn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth('signup');
                  }}
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-3 text-sm font-bold text-[#07080b] cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{t.nav.signUp}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between rounded-xl border border-[#f5c518]/30 bg-[#f5c518]/10 px-4 py-2.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#fde047]">
                  <User className="w-4 h-4" />
                  <span>@{user.username}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSignOut();
                    setMobileOpen(false);
                  }}
                  className="text-xs font-semibold text-slate-200 underline underline-offset-4 cursor-pointer"
                >
                  {t.nav.signOut}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
