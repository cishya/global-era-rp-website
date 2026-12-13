import { useRef, useState } from 'react';
import { Film, Play } from 'lucide-react';
import { SITE_CONFIG } from '../config/site';
import { useLanguage } from '../context/LanguageContext';
import { SocialIcon } from './Icons';

export function TrailerSection() {
  const { t } = useLanguage();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [hasStarted, setHasStarted] = useState(false);

  const youtube = SITE_CONFIG.socials.find((s) => s.id === 'youtube')!;

  const handlePlay = () => {
    setHasStarted(true);
    const el = videoRef.current;
    if (el) {
      el.play().catch(() => {
        // Fallback: native controls remain visible if autoplay with audio is blocked
      });
    }
  };

  return (
    <section
      id="trailer"
      className="relative scroll-mt-20 py-16 sm:py-24 border-t border-white/[0.06] bg-gradient-to-b from-[#07080b] via-[#0a0d14] to-[#07080b] overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-96 w-[52rem] rounded-full bg-[#f5c518]/[0.05] blur-[140px]"
      />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 sm:mb-10">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#f5c518]/30 bg-[#f5c518]/10 px-3 py-1">
              <Film className="w-3.5 h-3.5 text-[#fde047]" />
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#fde047]">
                {t.trailer.badge}
              </span>
            </div>

            <h2 className="mt-3 font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-white">
              {t.trailer.titlePrefix}{' '}
              <span className="gold-metallic-text">{t.trailer.titleHighlight}</span>
            </h2>
          </div>

          <a
            href={youtube.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-200 hover:border-red-500/45 hover:text-white transition-colors"
          >
            <SocialIcon platform="youtube" className="w-4 h-4 text-red-400" />
            <span>{t.trailer.subscribeYoutube}</span>
          </a>
        </div>

        <div className="relative rounded-2xl overflow-hidden border border-white/15 bg-[#050608] shadow-[0_28px_80px_rgba(0,0,0,0.8)]">
          <div className="absolute top-0 inset-x-0 z-20 h-[2px] bg-gradient-to-r from-transparent via-[#f5c518]/80 to-transparent pointer-events-none" />

          <div className="relative aspect-video w-full bg-black">
            <video
              ref={videoRef}
              src={SITE_CONFIG.brand.trailerMp4}
              poster={SITE_CONFIG.brand.trailerPoster}
              controls={hasStarted}
              playsInline
              preload="metadata"
              onPlay={() => setHasStarted(true)}
              className="h-full w-full object-cover"
            >
              Your browser does not support embedded MP4 playback.
            </video>

            {!hasStarted && (
              <div
                onClick={handlePlay}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handlePlay();
                  }
                }}
                aria-label="Play Global Era Roleplay demo trailer"
                className="group absolute inset-0 z-10 flex items-center justify-center bg-gradient-to-t from-black/75 via-black/20 to-black/35 cursor-pointer"
              >
                <div className="flex flex-col items-center gap-4 px-4 text-center">
                  <span className="relative inline-flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-full border-2 border-[#fde047]/80 bg-[#07080b]/80 backdrop-blur-md shadow-[0_0_48px_rgba(245,197,24,0.35)] transition-transform duration-300 group-hover:scale-108 group-hover:bg-[#f5c518] group-hover:border-[#fde047]">
                    <Play className="w-8 h-8 sm:w-9 sm:h-9 translate-x-0.5 fill-current text-[#fde047] group-hover:text-[#07080b] transition-colors" />
                  </span>
                  <div className="rounded-full border border-white/15 bg-[#07080b]/80 backdrop-blur-md px-4 py-1.5 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-white">
                    {t.trailer.playOverlay}
                  </div>
                </div>

                <span className="hidden sm:inline-flex absolute bottom-4 right-5 rounded-md border border-white/15 bg-[#07080b]/85 px-2.5 py-1 font-mono text-[11px] text-slate-300">
                  {t.trailer.durationMeta}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
