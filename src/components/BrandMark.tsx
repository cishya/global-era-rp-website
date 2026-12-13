import { SITE_CONFIG } from '../config/site';
import { useLanguage } from '../context/LanguageContext';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

const SIZE_MAP = {
  sm: {
    img: 'h-8 w-8 sm:h-9 sm:w-9',
    title: 'text-[1.1rem] min-[375px]:text-lg sm:text-xl md:text-2xl',
    bar: 'h-[2px] w-8 sm:w-10',
  },
  md: {
    img: 'h-10 w-10 sm:h-11 sm:w-11',
    title: 'text-2xl sm:text-[1.65rem]',
    bar: 'h-[2px] w-12',
  },
  lg: {
    img: 'h-14 w-14 sm:h-16 sm:w-16',
    title: 'text-3xl sm:text-4xl',
    bar: 'h-[3px] w-16',
  },
} as const;

export function BrandMark({ size = 'md', showTagline = false }: BrandMarkProps) {
  const { t } = useLanguage();
  const styles = SIZE_MAP[size];

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <picture className="shrink-0">
        <source srcSet={SITE_CONFIG.brand.logoWebp} type="image/webp" />
        <img
          src={SITE_CONFIG.brand.logoPng}
          alt="Global Era Roleplay GE emblem"
          width={1024}
          height={1024}
          className={`${styles.img} object-contain drop-shadow-[0_4px_14px_rgba(245,197,24,0.22)]`}
        />
      </picture>

      <div className="flex flex-col leading-none">
        <span className={`${styles.bar} rounded-full bg-gradient-to-r from-[#fde047] via-[#f5c518] to-transparent mb-1`} />
        <div
          className={`font-display font-extrabold tracking-[0.04em] uppercase ${styles.title} leading-[0.92]`}
        >
          <span className="gold-metallic-text">{SITE_CONFIG.brand.firstWord}</span>{' '}
          <span className="text-white">{SITE_CONFIG.brand.secondWord}</span>
        </div>
        {showTagline && (
          <span className="mt-1 font-mono text-[10px] tracking-[0.18em] uppercase text-slate-400">
            {t.footer.brandSub}
          </span>
        )}
      </div>
    </div>
  );
}
