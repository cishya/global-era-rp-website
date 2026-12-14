import { useState, type MouseEvent } from 'react';
import { SITE_CONFIG } from '../config/site';
import { useLanguage } from '../context/LanguageContext';
import { BrandMark } from './BrandMark';
import { SocialIcon } from './Icons';
import type { AppRoute } from './Navbar';
import { PressKitModal } from './PressKitModal';
import { StudioMark } from './StudioMark';

interface FooterProps {
  currentRoute?: AppRoute;
  onNavigate?: (route: AppRoute, sectionId?: string) => void;
}

export function Footer({ currentRoute = 'home', onNavigate }: FooterProps) {
  const { t } = useLanguage();
  const [pressOpen, setPressOpen] = useState(false);

  const handleSectionClick = (e: MouseEvent<HTMLAnchorElement>, sectionId: string) => {
    if (currentRoute !== 'home' && onNavigate) {
      e.preventDefault();
      onNavigate('home', sectionId);
    }
  };

  return (
    <>
      <footer className="border-t border-white/10 bg-[#050608] py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-white/[0.08]">
            <div className="md:col-span-5 space-y-4">
              <BrandMark size="md" showTagline />
              <p className="max-w-sm text-sm text-slate-400 leading-relaxed">
                {t.footer.description}
              </p>

              <div className="inline-flex items-center gap-4 rounded-xl border border-white/[0.08] bg-[#0b0e14] px-4 py-3">
                <StudioMark
                  variant="lockup"
                  className="h-14 w-auto"
                  alt="Bort Studios official logo"
                />
                <div className="border-l border-white/10 pl-4 space-y-0.5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">
                    Developed &amp; Published By
                  </p>
                  <p className="text-sm font-bold text-white">
                    {SITE_CONFIG.studio.name}
                  </p>
                  <p className="text-xs text-slate-400">
                    {SITE_CONFIG.studio.tagline}
                  </p>
                </div>
              </div>
            </div>

            <div className="md:col-span-3 space-y-3">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-slate-400">
                {t.footer.navigationTitle}
              </p>
              <ul className="space-y-2 text-sm text-slate-300">
                <li>
                  <a
                    href={currentRoute === 'home' ? '#overview' : '/#overview'}
                    onClick={(e) => handleSectionClick(e, 'overview')}
                    className="hover:text-[#fde047] transition-colors"
                  >
                    {t.nav.overview}
                  </a>
                </li>
                <li>
                  <a
                    href={currentRoute === 'home' ? '#trailer' : '/#trailer'}
                    onClick={(e) => handleSectionClick(e, 'trailer')}
                    className="hover:text-[#fde047] transition-colors"
                  >
                    {t.nav.trailer}
                  </a>
                </li>
                <li>
                  <a
                    href={currentRoute === 'home' ? '#pillars' : '/#pillars'}
                    onClick={(e) => handleSectionClick(e, 'pillars')}
                    className="hover:text-[#fde047] transition-colors"
                  >
                    {t.nav.world}
                  </a>
                </li>
                <li>
                  <a
                    href={currentRoute === 'home' ? '#devblog' : '/#devblog'}
                    onClick={(e) => handleSectionClick(e, 'devblog')}
                    className="hover:text-[#fde047] transition-colors"
                  >
                    {t.nav.devBlog}
                  </a>
                </li>
                <li>
                  <a
                    href={currentRoute === 'home' ? '#beta' : '/#beta'}
                    onClick={(e) => handleSectionClick(e, 'beta')}
                    className="hover:text-[#fde047] transition-colors"
                  >
                    {t.nav.betaTest}
                  </a>
                </li>
                <li>
                  <a
                    href={currentRoute === 'home' ? '#channels' : '/#channels'}
                    onClick={(e) => handleSectionClick(e, 'channels')}
                    className="hover:text-[#fde047] transition-colors"
                  >
                    {t.nav.channels}
                  </a>
                </li>
                <li>
                  <a
                    href="/shop"
                    onClick={(e) => {
                      if (onNavigate) {
                        e.preventDefault();
                        onNavigate('shop');
                      }
                    }}
                    className="hover:text-[#fde047] transition-colors"
                  >
                    {t.nav.shop}
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setPressOpen(true)}
                    className="text-left hover:text-[#fde047] transition-colors cursor-pointer"
                  >
                    {t.footer.mediaKitBtn}
                  </button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4 space-y-3">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-slate-400">
                {t.footer.channelsTitle}
              </p>
              <div className="space-y-2">
                {SITE_CONFIG.socials.map((social) => (
                  <a
                    key={social.id}
                    href={social.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#0b0e14] px-3.5 py-2.5 text-sm text-slate-200 hover:border-[#f5c518]/40 hover:text-white transition-colors"
                  >
                    <span className="inline-flex items-center gap-2.5 font-medium">
                      <SocialIcon platform={social.id} className="w-4 h-4 text-[#fde047]" />
                      <span>{social.name}</span>
                    </span>
                    <span className="font-mono text-xs text-slate-400">
                      {social.handle}
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
            <p>
              &copy; {new Date().getFullYear()} {SITE_CONFIG.brand.name} &bull;{' '}
              {SITE_CONFIG.studio.name}. {t.footer.rights}
            </p>
            <p className="leading-relaxed">{t.footer.communityLine}</p>
          </div>
        </div>
      </footer>

      <PressKitModal open={pressOpen} onClose={() => setPressOpen(false)} />
    </>
  );
}
