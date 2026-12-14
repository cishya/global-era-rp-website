import { useState } from 'react';
import { ArrowRight, Megaphone, X } from 'lucide-react';
import type { PublicAnnouncement } from '../lib/api';

interface AnnouncementBannerProps {
  announcements: PublicAnnouncement[];
  onNavigateRoute: (href: string) => void;
}

export function AnnouncementBanner({
  announcements,
  onNavigateRoute,
}: AnnouncementBannerProps) {
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  const visible = announcements.find((a) => !dismissedIds.includes(a.id));
  if (!visible) return null;

  return (
    <div className="relative z-40 border-b border-[#f5c518]/25 bg-gradient-to-r from-[#0d1017] via-[#151a26] to-[#0d1017] mt-16 sm:mt-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1 rounded-full border border-[#f5c518]/40 bg-[#f5c518]/12 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#fde047] shrink-0">
            <Megaphone className="w-3 h-3" />
            {visible.badgeLabel}
          </span>
          <p className="text-slate-200 truncate">
            <strong className="text-white mr-1.5">{visible.title}:</strong>
            {visible.message}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {visible.ctaLabel && visible.ctaHref && (
            <a
              href={visible.ctaHref}
              onClick={(e) => {
                if (visible.ctaHref?.startsWith('/') || visible.ctaHref?.startsWith('#')) {
                  e.preventDefault();
                  onNavigateRoute(visible.ctaHref);
                }
              }}
              className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#fde047] hover:underline"
            >
              <span>{visible.ctaLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          )}
          <button
            type="button"
            onClick={() => setDismissedIds((prev) => [...prev, visible.id])}
            aria-label="Dismiss announcement"
            className="rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
