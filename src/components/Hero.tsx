import { ArrowRight, CheckCircle2, ChevronDown, Play, Sparkles } from 'lucide-react';
import { SITE_CONFIG } from '../config/site';
import { useLanguage } from '../context/LanguageContext';
import { SocialIcon } from './Icons';
import { StudioMark } from './StudioMark';

interface HeroProps {
  onOpenAuth: (mode: 'login' | 'signup') => void;
  betaPillOverride?: string;
}

export function Hero({ onOpenAuth, betaPillOverride }: HeroProps) {
  const { t } = useLanguage();
  const discord = SITE_CONFIG.socials.find((s) => s.id === 'discord')!;

  return (
    <section
      id="overview"
      className="relative min-h-[90vh] sm:min-h-screen flex items-center pt-24 pb-16 sm:pt-28 sm:pb-20 overflow-hidden"
    >
      <div className="absolute inset-0 z-0">
        <picture>
          <source srcSet={SITE_CONFIG.brand.heroCityWebp} type="image/webp" />
          <img
            src={SITE_CONFIG.brand.heroCityJpg}
            alt="Global Era Roleplay nocturnal metropolitan street"
            className="h-full w-full object-cover object-[68%_center] sm:object-center scale-[1.02]"
          />
        </picture>
        <div className="absolute inset-0 bg-gradient-to-r from-[#07080b] via-[#07080b]/86 to-[#07080b]/35" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07080b] via-transparent to-[#07080b]/75" />
        <div className="absolute inset-0 bg-architectural-grid opacity-40" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Hero Narrative */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex flex-wrap items-center gap-2.5 rounded-full border border-[#f5c518]/35 bg-[#0d1017]/85 backdrop-blur-md px-3.5 py-1.5">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#f5c518] opacity-80" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#f5c518]" />
                </span>
                <span className="font-mono text-[11px] sm:text-xs font-semibold tracking-[0.14em] uppercase text-[#fde047]">
                  {betaPillOverride || t.hero.betaPill}
                </span>
                <span className="text-slate-600">&bull;</span>
                <span className="font-mono text-[11px] sm:text-xs tracking-wider uppercase text-slate-200">
                  {t.hero.platformLabel}
                </span>
              </div>

              <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-[#0d1017]/85 backdrop-blur-md px-3 py-1.5">
                <StudioMark variant="mark" className="h-4 w-4 shrink-0" alt="Bort Studios emblem" />
                <span className="font-mono text-[11px] sm:text-xs font-semibold tracking-[0.12em] uppercase text-slate-200">
                  {SITE_CONFIG.studio.name}
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <p className="font-mono text-xs sm:text-sm tracking-[0.22em] uppercase text-slate-300">
                {t.hero.tagline}
              </p>
              <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl xl:text-[5.25rem] font-extrabold uppercase tracking-tight leading-[0.94] text-white">
                <span className="gold-metallic-text">GLOBAL</span>{' '}
                <span className="silver-metallic-text">ERA</span>{' '}
                <span className="text-white">ROLEPLAY</span>
              </h1>
            </div>

            <p className="max-w-xl text-base sm:text-lg text-slate-300 leading-relaxed">
              {t.hero.descBefore}{' '}
              <strong className="text-white">{t.hero.descPlatform}</strong>{' '}
              {t.hero.descMiddle}{' '}
              <span className="text-[#fde047] font-semibold">
                {t.hero.descBetaHighlight}
              </span>
              .
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-1">
              <a
                href={discord.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-6 py-3.5 text-sm sm:text-base font-bold text-[#07080b] shadow-[0_10px_32px_rgba(245,197,24,0.28)] hover:brightness-105 active:scale-[0.99] transition-all"
              >
                <SocialIcon platform="discord" className="w-5 h-5" />
                <span>{t.hero.joinDiscord}</span>
                <ArrowRight className="w-4 h-4" />
              </a>

              <a
                href="#trailer"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0d1017]/80 backdrop-blur-md px-6 py-3.5 text-sm sm:text-base font-semibold text-white hover:border-[#f5c518]/50 hover:bg-[#141824] transition-all"
              >
                <Play className="w-4 h-4 fill-current text-[#fde047]" />
                <span>{t.hero.watchTrailer}</span>
              </a>
            </div>

            <div className="pt-4 border-t border-white/10 flex flex-wrap items-center gap-x-6 gap-y-3">
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400">
                {t.hero.followUs}
              </span>
              <div className="flex flex-wrap items-center gap-5">
                {SITE_CONFIG.socials.map((social) => (
                  <a
                    key={social.id}
                    href={social.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group inline-flex items-center gap-2 text-sm font-semibold text-slate-200 hover:text-[#fde047] transition-colors"
                  >
                    <SocialIcon
                      platform={social.id}
                      className="w-4 h-4 text-slate-400 group-hover:text-[#fde047] transition-colors"
                    />
                    <span>{social.name}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Right Closed Beta Test Feature Panel */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="w-full max-w-md rounded-2xl border border-[#f5c518]/30 bg-[#0a0d13]/88 backdrop-blur-xl p-6 sm:p-7 shadow-[0_24px_64px_rgba(0,0,0,0.75)] relative overflow-hidden">
              <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#fde047] via-[#f5c518] to-transparent" />

              {/* Beta Test Header Bar */}
              <div className="flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 rounded-md border border-[#f5c518]/35 bg-[#f5c518]/12 px-2.5 py-1">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#f5c518] opacity-80" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[#f5c518]" />
                  </span>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#fde047] whitespace-nowrap">
                    {t.hero.betaCard.badge}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-slate-300 hidden sm:inline whitespace-nowrap">
                    {t.hero.betaCard.statusTag}
                  </span>
                  <picture>
                    <source srcSet={SITE_CONFIG.brand.logoWebp} type="image/webp" />
                    <img
                      src={SITE_CONFIG.brand.logoPng}
                      alt="Global Era GE Badge"
                      width={1024}
                      height={1024}
                      className="h-8 w-8 object-contain"
                    />
                  </picture>
                </div>
              </div>

              {/* Beta Test Main Headline */}
              <div className="mt-5 pb-4 border-b border-white/10">
                <h2 className="font-display text-4xl sm:text-[2.65rem] font-extrabold uppercase tracking-tight leading-[0.94] text-white">
                  {t.hero.betaCard.headingLine1}{' '}
                  <span className="gold-metallic-text">
                    {t.hero.betaCard.headingLine2}
                  </span>
                </h2>
                <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {t.hero.betaCard.subtitle}
                </p>
              </div>

              {/* Beta Testing Tracks */}
              <div className="mt-4 space-y-2.5">
                {t.hero.betaCard.tracks.map((track) => (
                  <div
                    key={track.code}
                    className="flex items-start gap-3 rounded-xl border border-white/[0.08] bg-white/[0.025] p-3"
                  >
                    <span className="shrink-0 font-mono text-[11px] font-bold text-[#fde047] rounded border border-[#f5c518]/30 bg-[#f5c518]/10 px-1.5 py-0.5 mt-0.5">
                      {track.code}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-xs sm:text-sm font-bold text-white">
                          {track.title}
                        </h3>
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#fde047] shrink-0" />
                      </div>
                      <p className="mt-0.5 text-xs text-slate-400 leading-snug">
                        {track.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Beta Actions */}
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-3.5 py-2.5 text-xs sm:text-sm font-bold text-[#07080b] hover:brightness-105 cursor-pointer transition-all"
                >
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>{t.hero.betaCard.primaryCta}</span>
                </button>
                <a
                  href={discord.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:border-[#5865F2]/60 hover:bg-[#5865F2]/15 transition-colors"
                >
                  <SocialIcon platform="discord" className="w-4 h-4 text-[#7C88FF]" />
                  <span>{t.hero.betaCard.secondaryCta}</span>
                </a>
              </div>

              {/* Footer Spec Strip */}
              <div className="mt-4 pt-3.5 border-t border-white/[0.08] flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                {t.hero.betaCard.footerSpecs.map((spec) => (
                  <span key={spec}>{spec}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <a
        href="#trailer"
        aria-label={t.hero.scrollDown}
        className="hidden sm:inline-flex absolute bottom-6 left-1/2 -translate-x-1/2 z-10 h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-[#07080b]/70 text-slate-300 hover:border-[#f5c518]/50 hover:text-[#fde047] transition-colors"
      >
        <ChevronDown className="w-5 h-5" />
      </a>
    </section>
  );
}
