import { useState } from 'react';
import { Check, Copy, ExternalLink, Radio } from 'lucide-react';
import { SITE_CONFIG, type SocialPlatformId } from '../config/site';
import { useLanguage } from '../context/LanguageContext';
import { SocialIcon } from './Icons';

const CARD_STYLE_MAP: Record<
  SocialPlatformId,
  { borderHover: string; badgeBg: string; iconColor: string; ctaClass: string }
> = {
  discord: {
    borderHover: 'hover:border-[#5865F2]/60',
    badgeBg: 'border-[#5865F2]/30 bg-[#5865F2]/15 text-[#9AA5FF]',
    iconColor: 'text-[#7C88FF]',
    ctaClass:
      'bg-[#5865F2] hover:bg-[#4752C4] text-white shadow-[0_8px_24px_rgba(88,101,242,0.25)]',
  },
  tiktok: {
    borderHover: 'hover:border-[#25F4EE]/55',
    badgeBg: 'border-[#25F4EE]/30 bg-[#25F4EE]/10 text-[#6FF7F2]',
    iconColor: 'text-[#25F4EE]',
    ctaClass:
      'border border-white/15 bg-white/[0.06] hover:bg-white/[0.12] text-white',
  },
  youtube: {
    borderHover: 'hover:border-red-500/55',
    badgeBg: 'border-red-500/30 bg-red-500/15 text-red-300',
    iconColor: 'text-red-400',
    ctaClass:
      'border border-red-500/35 bg-red-500/15 hover:bg-red-500/25 text-white',
  },
};

export function SocialChannels() {
  const { t } = useLanguage();
  const [copiedId, setCopiedId] = useState<SocialPlatformId | null>(null);

  const handleCopy = async (id: SocialPlatformId, handle: string) => {
    try {
      await navigator.clipboard.writeText(handle);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2000);
    } catch {
      // Clipboard may be restricted in non-HTTPS contexts
    }
  };

  return (
    <section
      id="channels"
      className="relative scroll-mt-20 py-20 sm:py-28 border-t border-white/[0.06] bg-gradient-to-b from-[#07080b] to-[#0a0d14]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#f5c518]/30 bg-[#f5c518]/10 px-3 py-1">
              <Radio className="w-3.5 h-3.5 text-[#fde047]" />
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#fde047]">
                {t.channels.badge}
              </span>
            </div>

            <h2 className="mt-4 font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-white">
              {t.channels.titlePrefix}{' '}
              <span className="gold-metallic-text">{t.channels.titleHighlight}</span>
            </h2>
            <p className="mt-3 text-slate-300 text-base leading-relaxed">
              {t.channels.subtitlePrefix} <strong className="text-white">Discord</strong>,{' '}
              <strong className="text-white">TikTok</strong>, &amp;{' '}
              <strong className="text-white">YouTube</strong> {t.channels.subtitleSuffix}
            </p>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6">
          {SITE_CONFIG.socials.map((social) => {
            const theme = CARD_STYLE_MAP[social.id];
            const copy = t.channels.items.find((x) => x.id === social.id) ?? social;
            const isCopied = copiedId === social.id;

            return (
              <article
                key={social.id}
                className={`group rounded-2xl border border-white/10 bg-[#0d1017] p-6 sm:p-7 flex flex-col justify-between transition-all ${theme.borderHover} hover:-translate-y-0.5 hover:shadow-[0_20px_50px_rgba(0,0,0,0.55)]`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-[#07080b]">
                        <SocialIcon
                          platform={social.id}
                          className={`w-6 h-6 ${theme.iconColor}`}
                        />
                      </div>
                      <div>
                        <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-white">
                          {social.name}
                        </h3>
                        <p className="font-mono text-xs text-slate-400">
                          {social.handle}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider ${theme.badgeBg}`}
                    >
                      {copy.badge}
                    </span>
                  </div>

                  <h4 className="mt-5 text-base font-bold text-white">
                    {copy.tagline}
                  </h4>
                  <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                    {copy.description}
                  </p>
                </div>

                <div className="mt-6 pt-5 border-t border-white/10 flex items-center gap-2.5">
                  <a
                    href={social.url}
                    target="_blank"
                    rel="noreferrer"
                    className={`flex-1 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all ${theme.ctaClass}`}
                  >
                    <span>{copy.ctaLabel}</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>

                  <button
                    type="button"
                    onClick={() => handleCopy(social.id, social.handle)}
                    aria-label={`Copy ${social.name} handle ${social.handle}`}
                    title={isCopied ? t.channels.copied : `Copy ${social.handle}`}
                    className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold cursor-pointer transition-colors ${
                      isCopied
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : 'border-white/12 bg-white/[0.04] text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>{t.channels.copied}</span>
                      </>
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
