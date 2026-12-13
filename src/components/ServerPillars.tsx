import { Briefcase, Car, HeartPulse, Shield } from 'lucide-react';
import { SITE_CONFIG } from '../config/site';
import { useLanguage } from '../context/LanguageContext';

const CAREER_ICON_MAP = [Shield, HeartPulse, Briefcase, Car] as const;

export function ServerPillars() {
  const { t } = useLanguage();

  return (
    <section
      id="pillars"
      className="relative scroll-mt-20 py-20 sm:py-28 border-t border-white/[0.06] bg-[#07080b]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#f5c518]" />
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-300">
                {t.world.badge}
              </span>
            </div>

            <h2 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-white leading-[0.98]">
              {t.world.titleBefore}{' '}
              <span className="gold-metallic-text">{t.world.titleHighlight}</span>{' '}
              {t.world.titleAfter}
            </h2>
          </div>

          <p className="max-w-md text-slate-300 text-sm sm:text-base leading-relaxed">
            {t.world.subtitle}
          </p>
        </div>

        <div className="mt-10 sm:mt-12 grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {SITE_CONFIG.careers.map((career, idx) => {
            const Icon = CAREER_ICON_MAP[idx % CAREER_ICON_MAP.length];
            const copy = t.world.careers[idx] ?? career;
            return (
              <article
                key={career.name}
                className="group rounded-2xl overflow-hidden border border-white/10 bg-[#0d1017] hover:border-[#f5c518]/45 transition-all hover:shadow-[0_20px_50px_rgba(0,0,0,0.6)]"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#07080b]">
                  <img
                    src={career.image}
                    alt={career.alt}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0d1017] via-[#0d1017]/20 to-black/25" />

                  <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                    <span className="rounded-md border border-white/15 bg-[#07080b]/80 backdrop-blur-md px-2.5 py-1 font-mono text-[10px] font-semibold tracking-[0.16em] uppercase text-[#fde047]">
                      {copy.tag}
                    </span>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#07080b]/80 backdrop-blur-md text-slate-200 group-hover:border-[#f5c518]/45 group-hover:text-[#fde047] transition-colors">
                      <Icon className="w-4 h-4" />
                    </span>
                  </div>
                </div>

                <div className="p-5 sm:p-6">
                  <h3 className="font-display text-2xl sm:text-[1.65rem] font-bold uppercase tracking-wide text-white group-hover:text-[#fde047] transition-colors">
                    {copy.name}
                  </h3>
                  <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                    {copy.detail}
                  </p>
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-10 sm:mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {t.world.pillars.map((pillar) => (
            <article
              key={pillar.code}
              className="group rounded-2xl border border-white/10 bg-[#0d1017]/90 p-6 hover:border-[#f5c518]/40 hover:bg-[#121622] transition-all"
            >
              <span className="inline-block font-mono text-xs font-semibold tracking-widest text-[#fde047] mb-3">
                {pillar.code}
              </span>
              <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-white group-hover:text-[#fde047] transition-colors">
                {pillar.title}
              </h3>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                {pillar.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
