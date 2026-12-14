import { jsonResponse } from '../lib/http';

export interface PublicAnnouncement {
  id: string;
  title: string;
  message: string;
  badgeLabel: string;
  ctaLabel: string | null;
  ctaHref: string | null;
  severity: 'info' | 'beta' | 'maintenance';
  updatedAt: string;
}

export interface PublicDevBlogOverride {
  id: string;
  tag: string | null;
  title: string | null;
  caption: string | null;
}

export async function handlePublicSiteContent(_request: Request, env: Env): Promise<Response> {
  const [announcementsRes, overridesRes, devBlogRes] = await Promise.all([
    env.DB.prepare(
      `SELECT id, title, message, badge_label, cta_label, cta_href, severity, updated_at
       FROM site_announcements
       WHERE is_published = 1
       ORDER BY updated_at DESC
       LIMIT 3`
    ).all<{
      id: string;
      title: string;
      message: string;
      badge_label: string;
      cta_label: string | null;
      cta_href: string | null;
      severity: 'info' | 'beta' | 'maintenance';
      updated_at: string;
    }>(),
    env.DB.prepare(
      `SELECT key, value_text FROM site_cms_overrides WHERE is_enabled = 1`
    ).all<{ key: string; value_text: string }>(),
    env.DB.prepare(
      `SELECT id, tag, title, caption FROM devblog_overrides WHERE is_enabled = 1`
    ).all<{ id: string; tag: string | null; title: string | null; caption: string | null }>(),
  ]);

  const announcements: PublicAnnouncement[] = (announcementsRes.results ?? []).map((a) => ({
    id: a.id,
    title: a.title,
    message: a.message,
    badgeLabel: a.badge_label,
    ctaLabel: a.cta_label,
    ctaHref: a.cta_href,
    severity: a.severity,
    updatedAt: a.updated_at,
  }));

  const overrides: Record<string, string> = {};
  for (const row of overridesRes.results ?? []) {
    overrides[row.key] = row.value_text;
  }

  const devBlogOverrides: Record<string, PublicDevBlogOverride> = {};
  for (const row of devBlogRes.results ?? []) {
    devBlogOverrides[row.id] = {
      id: row.id,
      tag: row.tag,
      title: row.title,
      caption: row.caption,
    };
  }

  return jsonResponse({ announcements, overrides, devBlogOverrides });
}
