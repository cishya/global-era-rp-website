import { SITE_CONFIG } from '../config/site';

interface StudioMarkProps {
  variant?: 'mark' | 'lockup';
  className?: string;
  alt?: string;
}

/**
 * Renders the official transparent Bort Studios emblem ("mark") or full stacked
 * studio lockup ("lockup") using WebP with PNG fallback.
 */
export function StudioMark({
  variant = 'mark',
  className = 'h-6 w-6',
  alt = 'Bort Studios official logo',
}: StudioMarkProps) {
  const isLockup = variant === 'lockup';
  const webpSrc = isLockup ? SITE_CONFIG.studio.logoWebp : SITE_CONFIG.studio.markWebp;
  const pngSrc = isLockup ? SITE_CONFIG.studio.logoPng : SITE_CONFIG.studio.markPng;

  return (
    <picture className="inline-flex shrink-0 items-center justify-center select-none">
      <source srcSet={webpSrc} type="image/webp" />
      <img
        src={pngSrc}
        alt={alt}
        width={isLockup ? 521 : 650}
        height={isLockup ? 881 : 650}
        loading="lazy"
        decoding="async"
        className={`object-contain ${className}`}
      />
    </picture>
  );
}
