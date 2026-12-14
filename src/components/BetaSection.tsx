import { ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { SITE_CONFIG } from '../config/site';
import { useLanguage } from '../context/LanguageContext';
import { SocialIcon } from './Icons';

interface BetaSectionProps {
  entryTitleOverride?: string;
}

export function BetaSection({ entryTitleOverride }: BetaSectionProps = {}) {
  const { t } = useLanguage();
  const discord = SITE_CONFIG.socials.find((s) => s.id === 'discord')!;

  return (
    <section
      id="beta"
      className="relative scroll-mt-20 py-20 sm:py-28 border-t border-white/[0.06] bg-gradient-to-b from-[#090b11] via-[#07080b] to-[#090b11] overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 h-80 w-[44rem] rounded-full bg-[#f5c518]/[0.06] blur-[120px]"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#f5c518]/35 bg-[#f5c518]/10 px-3.5 py-1.5">
            <Clock className="w-3.5 h-3.5 text-[#fde047]" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#fde047]">
              {t.beta.badge}
            </span>
          </div>

          <h2 className="mt-4 font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold uppercase tracking-tight text-white leading-[0.96]">
            {t.beta.titlePrefix}{' '}
            <span className="gold-metallic-text">{t.beta.titleHighlight}</span>
          </h2>

          <p className="mt-4 text-base sm:text-lg text-slate-300 leading-relaxed">
            {t.beta.description}
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-5">
          {SITE_CONFIG.roadmap.map((base, idx) => {
            const stage = t.beta.roadmap[idx] ?? base;
            const isComingSoon = base.status === 'coming-soon';
            const isComplete = base.status === 'complete';

            return (
              <div
                key={base.phase}
                className={`relative rounded-2xl p-6 sm:p-7 border transition-all ${
                  isComingSoon
                    ? 'border-[#f5c518]/55 bg-gradient-to-b from-[#161923] to-[#0d1017] shadow-[0_16px_48px_rgba(245,197,24,0.1)]'
                    : 'border-white/10 bg-[#0d1017]/90'
                }`}
              >
                {isComingSoon && (
                  <div className="absolute top-0 inset-x-6 h-[2px] bg-gradient-to-r from-transparent via-[#f5c518] to-transparent" />
                )}

                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-xs font-semibold tracking-widest text-slate-400">
                    {stage.phase}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                      isComingSoon
                        ? 'bg-[#f5c518]/15 text-[#fde047] border border-[#f5c518]/35'
                        : isComplete
                        ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/25'
                        : 'bg-white/5 text-slate-300 border border-white/10'
                    }`}
                  >
                    {isComingSoon && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#f5c518] animate-pulse" />
                    )}
                    {stage.statusLabel}
                  </span>
                </div>

                <h3 className="mt-4 font-display text-2xl sm:text-[1.75rem] font-bold uppercase text-white">
                  {stage.title}
                </h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                  {stage.summary}
                </p>

                <ul className="mt-5 space-y-2.5 border-t border-white/10 pt-4">
                  {stage.items.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-300"
                    >
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          isComingSoon
                            ? 'text-[#fde047]'
                            : isComplete
                            ? 'text-emerald-400'
                            : 'text-slate-500'
                        }`}
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        <div className="mt-8 rounded-2xl border border-white/12 bg-[#0d1017] p-6 sm:p-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-white/10">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#fde047]">
                {t.beta.entryEyebrow}
              </span>
              <h3 className="mt-1 font-display text-2xl sm:text-3xl font-bold uppercase text-white">
                {entryTitleOverride || t.beta.entryTitle}
              </h3>
            </div>

            <a
              href={discord.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-6 py-3 text-sm font-bold text-[#07080b] shadow-[0_8px_28px_rgba(245,197,24,0.24)] hover:brightness-105 transition-all"
            >
              <SocialIcon platform="discord" className="w-4 h-4" />
              <span>{t.beta.entryCta}</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>

          <ol className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            {t.beta.steps.map((item) => (
              <li
                key={item.step}
                className="flex items-start gap-3.5 rounded-xl border border-white/[0.07] bg-[#07080b]/70 p-4"
              >
                <span className="shrink-0 font-mono text-xs font-bold text-[#fde047] rounded-md border border-[#f5c518]/30 bg-[#f5c518]/10 px-2 py-1">
                  {item.step}
                </span>
                <div>
                  <h4 className="text-sm font-bold text-white">{item.title}</h4>
                  <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
