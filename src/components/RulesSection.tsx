import { useState } from 'react';
import { BookOpenCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export function RulesSection() {
  const { t } = useLanguage();
  const [activeId, setActiveId] = useState<string>('core');

  const activeCategory =
    t.rules.categories.find((cat) => cat.id === activeId) ?? t.rules.categories[0];

  return (
    <section
      id="rules"
      className="relative scroll-mt-20 py-20 sm:py-28 border-t border-white/[0.06] bg-[#07080b]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1">
              <BookOpenCheck className="w-3.5 h-3.5 text-[#fde047]" />
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-300">
                {t.rules.badge}
              </span>
            </div>

            <h2 className="mt-4 font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-white">
              {t.rules.titlePrefix}{' '}
              <span className="silver-metallic-text">{t.rules.titleHighlight}</span>
            </h2>
            <p className="mt-3 text-slate-300 text-base leading-relaxed">
              {t.rules.subtitle}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Server rule categories"
            className="flex flex-wrap xl:flex-nowrap gap-2 shrink-0"
          >
            {t.rules.categories.map((cat) => {
              const selected = cat.id === activeCategory.id;
              return (
                <button
                  key={cat.id}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  onClick={() => setActiveId(cat.id)}
                  className={`min-h-[42px] whitespace-nowrap rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    selected
                      ? 'bg-[#f5c518] text-[#07080b] shadow-[0_6px_20px_rgba(245,197,24,0.22)]'
                      : 'border border-white/10 bg-[#0d1017] text-slate-300 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-10 rounded-2xl border border-white/10 bg-[#0d1017] p-6 sm:p-8">
          <div className="pb-5 mb-6 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white">
              {activeCategory.label}
            </h3>
            <p className="text-sm text-slate-400">{activeCategory.summary}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {activeCategory.rules.map((rule) => (
              <div
                key={rule.code}
                className="rounded-xl border border-white/[0.08] bg-[#07080b]/80 p-5 hover:border-[#f5c518]/35 transition-colors"
              >
                <span className="font-mono text-xs font-semibold tracking-wider text-[#fde047]">
                  {rule.code}
                </span>
                <h4 className="mt-2 text-base font-bold text-white">
                  {rule.title}
                </h4>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                  {rule.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
