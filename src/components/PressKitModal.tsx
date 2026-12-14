import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { SITE_CONFIG } from '../config/site';
import { StudioMark } from './StudioMark';

interface PressKitModalProps {
  open: boolean;
  onClose: () => void;
}

export function PressKitModal({ open, onClose }: PressKitModalProps) {
  const [activeAsset, setActiveAsset] = useState<'game' | 'studio'>('game');

  useEffect(() => {
    if (!open) return;
    setActiveAsset('game');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="press-kit-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#0d1017] p-6 sm:p-8 shadow-[0_28px_80px_rgba(0,0,0,0.85)] relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close brand kit modal"
          className="absolute top-4 right-4 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#fde047]">
          Official Media Assets
        </span>
        <h3
          id="press-kit-title"
          className="mt-1 font-display text-3xl font-extrabold uppercase text-white"
        >
          {activeAsset === 'game' ? 'Global Era RP Brand Emblem' : 'Bort Studios Official Logo'}
        </h3>

        <div className="mt-4 inline-flex rounded-xl border border-white/10 bg-[#07080b] p-1">
          <button
            type="button"
            onClick={() => setActiveAsset('game')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
              activeAsset === 'game'
                ? 'bg-[#f5c518] text-[#07080b]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Global Era RP
          </button>
          <button
            type="button"
            onClick={() => setActiveAsset('studio')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
              activeAsset === 'studio'
                ? 'bg-[#f5c518] text-[#07080b]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Bort Studios
          </button>
        </div>

        <p className="mt-3 text-sm text-slate-300 leading-relaxed">
          {activeAsset === 'game'
            ? 'High-resolution transparent PNG files for stream overlays, creator thumbnails, and community partners.'
            : 'Official company lockup and emblem for Bort Studios, creator and publisher of Global Era Roleplay.'}
        </p>

        {activeAsset === 'game' ? (
          <>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#07080b] p-5">
                <picture>
                  <source srcSet={SITE_CONFIG.brand.logoWebp} type="image/webp" />
                  <img
                    src={SITE_CONFIG.brand.logoPng}
                    alt="Global Era emblem on dark surface"
                    className="h-24 w-24 object-contain"
                  />
                </picture>
                <span className="mt-3 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  On Dark
                </span>
              </div>
              <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-slate-100 p-5">
                <picture>
                  <source srcSet={SITE_CONFIG.brand.logoWebp} type="image/webp" />
                  <img
                    src={SITE_CONFIG.brand.logoPng}
                    alt="Global Era emblem on light surface"
                    className="h-24 w-24 object-contain"
                  />
                </picture>
                <span className="mt-3 font-mono text-[10px] uppercase tracking-wider text-slate-600">
                  On Light
                </span>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <a
                href={SITE_CONFIG.brand.logoPng2048}
                download="global-era-rp-logo-2048.png"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-4 py-2.5 text-sm font-bold text-[#07080b] hover:brightness-105 transition-all"
              >
                <Download className="w-4 h-4" />
                <span>2048px HD PNG</span>
              </a>
              <a
                href={SITE_CONFIG.brand.logoPng}
                download="global-era-rp-logo-1024.png"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/[0.1] transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>1024px Web PNG</span>
              </a>
            </div>
          </>
        ) : (
          <>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#07080b] p-5">
                <StudioMark
                  variant="lockup"
                  className="h-24 w-auto"
                  alt="Bort Studios full lockup on dark surface"
                />
                <span className="mt-3 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Studio Lockup
                </span>
              </div>
              <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-slate-100 p-5">
                <StudioMark
                  variant="mark"
                  className="h-24 w-24"
                  alt="Bort Studios emblem mark on light surface"
                />
                <span className="mt-3 font-mono text-[10px] uppercase tracking-wider text-slate-600">
                  Emblem on Light
                </span>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <a
                href={SITE_CONFIG.studio.logoPng}
                download="bort-studios-logo.png"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-4 py-2.5 text-sm font-bold text-[#07080b] hover:brightness-105 transition-all"
              >
                <Download className="w-4 h-4" />
                <span>Full Lockup PNG</span>
              </a>
              <a
                href={SITE_CONFIG.studio.markPng}
                download="bort-studios-mark.png"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/[0.1] transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Emblem Mark PNG</span>
              </a>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
