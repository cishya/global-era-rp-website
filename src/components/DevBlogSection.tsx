import { useEffect, useState } from 'react';
import { Camera, ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { SITE_CONFIG, type DevBlogPreview } from '../config/site';
import { useLanguage } from '../context/LanguageContext';
import type { PublicDevBlogOverride } from '../lib/api';

type FilterId = 'all' | DevBlogPreview['category'];

interface DevBlogSectionProps {
  devBlogOverrides?: Record<string, PublicDevBlogOverride>;
}

export function DevBlogSection({ devBlogOverrides }: DevBlogSectionProps = {}) {
  const { t } = useLanguage();
  const [filter, setFilter] = useState<FilterId>('all');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const filters: { id: FilterId; label: string }[] = [
    { id: 'all', label: t.devBlog.filters.all },
    { id: 'public-safety', label: t.devBlog.filters.publicSafety },
    { id: 'enterprise', label: t.devBlog.filters.enterprise },
    { id: 'interiors', label: t.devBlog.filters.interiors },
  ];

  const mergedItems = SITE_CONFIG.devBlogPreviews.map((base) => {
    const localized = t.devBlog.items.find((x) => x.id === base.id);
    const cms = devBlogOverrides?.[base.id];
    return {
      ...base,
      tag: cms?.tag || localized?.tag || base.tag,
      categoryLabel: localized?.categoryLabel ?? base.categoryLabel,
      title: cms?.title || localized?.title || base.title,
      caption: cms?.caption || localized?.caption || base.caption,
    };
  });

  const items =
    filter === 'all'
      ? mergedItems
      : mergedItems.filter((item) => item.category === filter);

  const activeItem = activeIndex !== null ? items[activeIndex] ?? null : null;

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveIndex(null);
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev === null ? null : (prev + 1) % items.length));
      }
      if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + items.length) % items.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, items.length]);

  const handleFilterChange = (next: FilterId) => {
    setFilter(next);
    setActiveIndex(null);
  };

  return (
    <section
      id="devblog"
      className="relative scroll-mt-20 py-20 sm:py-28 border-t border-white/[0.06] bg-[#07080b]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#f5c518]/30 bg-[#f5c518]/10 px-3 py-1">
              <Camera className="w-3.5 h-3.5 text-[#fde047]" />
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#fde047]">
                {t.devBlog.badge}
              </span>
            </div>

            <h2 className="mt-4 font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-white">
              {t.devBlog.titlePrefix}{' '}
              <span className="gold-metallic-text">{t.devBlog.titleHighlight}</span>
            </h2>
            <p className="mt-3 text-slate-300 text-base leading-relaxed">
              {t.devBlog.subtitle}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Dev blog preview categories"
            className="flex flex-wrap gap-2 shrink-0"
          >
            {filters.map((f) => {
              const selected = filter === f.id;
              return (
                <button
                  key={f.id}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  onClick={() => handleFilterChange(f.id)}
                  className={`min-h-[42px] whitespace-nowrap rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    selected
                      ? 'bg-[#f5c518] text-[#07080b] shadow-[0_6px_20px_rgba(245,197,24,0.22)]'
                      : 'border border-white/10 bg-[#0d1017] text-slate-300 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {items.map((item, idx) => (
            <article
              key={item.id}
              className="group rounded-2xl overflow-hidden border border-white/10 bg-[#0d1017] flex flex-col hover:border-[#f5c518]/45 transition-all hover:-translate-y-0.5 hover:shadow-[0_20px_48px_rgba(0,0,0,0.6)]"
            >
              <button
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Inspect ${item.title} screenshot`}
                className="relative aspect-[16/9] w-full overflow-hidden bg-[#07080b] text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f5c518]"
              >
                <img
                  src={item.image}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0d1017] via-transparent to-black/25" />

                <span className="absolute top-3 left-3 rounded-md border border-white/15 bg-[#07080b]/80 backdrop-blur-md px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider text-[#fde047]">
                  {item.tag}
                </span>

                <span className="absolute bottom-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#07080b]/80 backdrop-blur-md text-slate-200 opacity-85 group-hover:opacity-100 group-hover:border-[#f5c518]/50 group-hover:text-[#fde047] transition-all">
                  <Expand className="w-4 h-4" />
                </span>
              </button>

              <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400">
                    {item.categoryLabel}
                  </span>
                  <h3 className="mt-1.5 font-display text-2xl font-bold uppercase tracking-wide text-white group-hover:text-[#fde047] transition-colors">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                    {item.caption}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {activeItem && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="devblog-lightbox-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/88 backdrop-blur-md"
          onClick={() => setActiveIndex(null)}
        >
          <div
            className="w-full max-w-5xl rounded-2xl border border-white/15 bg-[#0b0e14] overflow-hidden shadow-[0_32px_90px_rgba(0,0,0,0.9)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-white/10">
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-mono text-xs font-semibold text-[#fde047] shrink-0">
                  {activeItem.tag}
                </span>
                <span className="text-slate-600">&bull;</span>
                <h3
                  id="devblog-lightbox-title"
                  className="font-display text-xl sm:text-2xl font-bold uppercase text-white truncate"
                >
                  {activeItem.title}
                </h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono text-xs text-slate-400 mr-1">
                  {String(activeIndex + 1).padStart(2, '0')} /{' '}
                  {String(items.length).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveIndex(null)}
                  aria-label="Close dev blog preview"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative bg-[#07080b] aspect-[16/9] max-h-[70vh] w-full flex items-center justify-center">
              <img
                src={activeItem.image}
                alt={activeItem.title}
                className="h-full w-full object-contain"
              />

              {items.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((activeIndex - 1 + items.length) % items.length)
                    }
                    aria-label="Previous dev blog image"
                    className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#07080b]/80 text-white hover:border-[#f5c518]/60 hover:text-[#fde047] cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveIndex((activeIndex + 1) % items.length)}
                    aria-label="Next dev blog image"
                    className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#07080b]/80 text-white hover:border-[#f5c518]/60 hover:text-[#fde047] cursor-pointer transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <div className="px-5 py-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <p className="text-sm text-slate-300">{activeItem.caption}</p>
              <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400 shrink-0">
                {activeItem.categoryLabel}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
