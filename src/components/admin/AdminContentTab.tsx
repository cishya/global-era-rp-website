import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  Edit3,
  Megaphone,
  Newspaper,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { SITE_CONFIG } from '../../config/site';
import {
  apiAdminDeleteAnnouncement,
  apiAdminGetContent,
  apiAdminRevertDevBlogOverride,
  apiAdminSaveAnnouncement,
  apiAdminSaveDevBlogOverride,
  apiAdminUpdateCmsOverride,
  type AdminAnnouncement,
  type AdminCmsOverride,
} from '../../lib/api';
import { ConfirmDialog } from './ConfirmDialog';

interface AdminContentTabProps {
  canWrite: boolean;
}

export function AdminContentTab({ canWrite }: AdminContentTabProps) {
  const [announcements, setAnnouncements] = useState<AdminAnnouncement[]>([]);
  const [overrides, setOverrides] = useState<AdminCmsOverride[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busyKey, setBusyKey] = useState<string | null>(null);

  // Announcement form (create or edit)
  const [editingAnnId, setEditingAnnId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [badgeLabel, setBadgeLabel] = useState('STUDIO NEWS');
  const [ctaLabel, setCtaLabel] = useState('');
  const [ctaHref, setCtaHref] = useState('#beta');
  const [severity, setSeverity] = useState<'info' | 'beta' | 'maintenance'>('beta');
  const [isPublished, setIsPublished] = useState(false);

  const [overrideEdits, setOverrideEdits] = useState<
    Record<string, { valueText: string; isEnabled: boolean }>
  >({});

  const [devBlogEdits, setDevBlogEdits] = useState<
    Record<string, { tag: string; title: string; caption: string; isEnabled: boolean }>
  >({});

  const [deleteTarget, setDeleteTarget] = useState<AdminAnnouncement | null>(null);
  const [revertNewsId, setRevertNewsId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiAdminGetContent();
      setAnnouncements(res.announcements);
      setOverrides(res.overrides);

      const nextOvr: Record<string, { valueText: string; isEnabled: boolean }> = {};
      for (const o of res.overrides) {
        nextOvr[o.key] = { valueText: o.valueText, isEnabled: o.isEnabled };
      }
      setOverrideEdits(nextOvr);

      const nextNews: Record<
        string,
        { tag: string; title: string; caption: string; isEnabled: boolean }
      > = {};
      for (const base of SITE_CONFIG.devBlogPreviews) {
        const saved = res.devBlogOverrides.find((x) => x.id === base.id);
        nextNews[base.id] = {
          tag: saved?.tag || base.tag,
          title: saved?.title || base.title,
          caption: saved?.caption || base.caption,
          isEnabled: saved?.isEnabled ?? false,
        };
      }
      setDevBlogEdits(nextNews);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load website content.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const resetAnnForm = () => {
    setEditingAnnId(null);
    setTitle('');
    setMessage('');
    setBadgeLabel('STUDIO NEWS');
    setCtaLabel('');
    setCtaHref('#beta');
    setSeverity('beta');
    setIsPublished(false);
  };

  const startEditAnnouncement = (ann: AdminAnnouncement) => {
    setEditingAnnId(ann.id);
    setTitle(ann.title);
    setMessage(ann.message);
    setBadgeLabel(ann.badgeLabel);
    setCtaLabel(ann.ctaLabel ?? '');
    setCtaHref(ann.ctaHref ?? '#beta');
    setSeverity(ann.severity);
    setIsPublished(ann.isPublished);
    setError('');
    setSuccess('');
  };

  const handleSaveAnnouncement = async (e: FormEvent) => {
    e.preventDefault();
    if (!canWrite) return;
    setBusyKey('save-ann');
    setError('');
    setSuccess('');
    try {
      await apiAdminSaveAnnouncement(
        {
          title,
          message,
          badgeLabel,
          ctaLabel: ctaLabel.trim() || undefined,
          ctaHref: ctaLabel.trim() ? ctaHref : undefined,
          severity,
          isPublished,
        },
        editingAnnId ?? undefined
      );
      setSuccess(
        editingAnnId
          ? `Updated announcement "${title}".`
          : `Saved announcement "${title}".`
      );
      resetAnnForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save announcement.');
    } finally {
      setBusyKey(null);
    }
  };

  const togglePublish = async (ann: AdminAnnouncement) => {
    if (!canWrite) return;
    setBusyKey(ann.id);
    setError('');
    setSuccess('');
    try {
      await apiAdminSaveAnnouncement(
        {
          title: ann.title,
          message: ann.message,
          badgeLabel: ann.badgeLabel,
          ctaLabel: ann.ctaLabel ?? undefined,
          ctaHref: ann.ctaHref ?? undefined,
          severity: ann.severity,
          isPublished: !ann.isPublished,
        },
        ann.id
      );
      setSuccess(
        !ann.isPublished
          ? `Published "${ann.title}" onto the live public banner.`
          : `Unpublished "${ann.title}". Public banner returns to default state.`
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update publish status.');
    } finally {
      setBusyKey(null);
    }
  };

  const confirmDeleteAnnouncement = async () => {
    if (!deleteTarget) return;
    const removedTitle = deleteTarget.title;
    setBusyKey(deleteTarget.id);
    setError('');
    setSuccess('');
    try {
      await apiAdminDeleteAnnouncement(deleteTarget.id);
      setDeleteTarget(null);
      setSuccess(`Deleted announcement "${removedTitle}".`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove announcement.');
    } finally {
      setBusyKey(null);
    }
  };

  const saveOverride = async (key: string) => {
    const state = overrideEdits[key];
    if (!state || !canWrite) return;
    setBusyKey(key);
    setError('');
    setSuccess('');
    try {
      await apiAdminUpdateCmsOverride(key, state);
      setSuccess(`Saved CMS slot "${key}" (${state.isEnabled ? 'active' : 'default'}).`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save CMS override.');
    } finally {
      setBusyKey(null);
    }
  };

  const saveDevBlogItem = async (id: string) => {
    const edit = devBlogEdits[id];
    if (!edit || !canWrite) return;
    setBusyKey(`news-${id}`);
    setError('');
    setSuccess('');
    try {
      await apiAdminSaveDevBlogOverride(id, edit);
      setSuccess(
        `Saved Dev Blog news item "${id}" (${edit.isEnabled ? 'live override active' : 'saved as draft'}).`
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update Dev Blog news.');
    } finally {
      setBusyKey(null);
    }
  };

  const confirmRevertNews = async () => {
    if (!revertNewsId) return;
    const targetId = revertNewsId;
    setBusyKey(`news-${targetId}`);
    setError('');
    setSuccess('');
    try {
      await apiAdminRevertDevBlogOverride(targetId);
      setRevertNewsId(null);
      setSuccess(`Reverted "${targetId}" cleanly back to original multilingual copy.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to revert Dev Blog news.');
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white">
          Announcements, News &amp; Safe CMS Slots
        </h2>
        <p className="text-xs sm:text-sm text-slate-400">
          Publish studio banners, update supported Dev Blog news cards, or manage controlled overrides without touching public page layouts or artwork.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-3.5 text-xs text-red-200">
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>{success}</span>
        </div>
      )}

      {canWrite && (
        <form
          onSubmit={handleSaveAnnouncement}
          className="rounded-2xl border border-white/12 bg-[#0d1017]/95 p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#fde047]" />
              <h3 className="font-display text-xl font-bold uppercase text-white">
                {editingAnnId ? 'Edit Website Announcement' : 'Create Website Announcement'}
              </h3>
            </div>
            {editingAnnId && (
              <button
                type="button"
                onClick={resetAnnForm}
                className="text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <input
              type="text"
              required
              placeholder="Headline (e.g. Closed Beta Wave 01 Schedule)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="sm:col-span-2 rounded-xl border border-white/15 bg-[#07080b] px-3.5 py-2 text-sm text-white placeholder:text-slate-500"
            />
            <select
              value={severity}
              onChange={(e) =>
                setSeverity(e.target.value as 'info' | 'beta' | 'maintenance')
              }
              className="rounded-xl border border-white/15 bg-[#07080b] px-3 py-2 text-sm text-white"
            >
              <option value="beta">Beta / Highlight</option>
              <option value="info">General Info</option>
              <option value="maintenance">Maintenance Notice</option>
            </select>
          </div>

          <textarea
            rows={2}
            required
            placeholder="Announcement message shown across banner..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-[#07080b] px-3.5 py-2 text-sm text-white placeholder:text-slate-500"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <input
              type="text"
              placeholder="Badge (STUDIO NEWS)"
              value={badgeLabel}
              onChange={(e) => setBadgeLabel(e.target.value)}
              className="rounded-xl border border-white/15 bg-[#07080b] px-3.5 py-2 text-xs text-white"
            />
            <input
              type="text"
              placeholder="Optional CTA Label (e.g. View Beta)"
              value={ctaLabel}
              onChange={(e) => setCtaLabel(e.target.value)}
              className="rounded-xl border border-white/15 bg-[#07080b] px-3.5 py-2 text-xs text-white"
            />
            <input
              type="text"
              placeholder="Optional CTA Link (#beta or /shop)"
              value={ctaHref}
              onChange={(e) => setCtaHref(e.target.value)}
              className="rounded-xl border border-white/15 bg-[#07080b] px-3.5 py-2 text-xs text-white"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
              />
              <span>Publish live on public website</span>
            </label>

            <button
              type="submit"
              disabled={busyKey === 'save-ann'}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-5 text-xs sm:text-sm font-bold text-[#07080b] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{editingAnnId ? 'Update Announcement' : 'Save Announcement'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Existing Announcements */}
      {loading ? (
        <div className="h-24 rounded-2xl border border-white/10 bg-[#0d1017] animate-pulse" />
      ) : announcements.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0d1017] p-6 text-center text-sm text-slate-400">
          No studio announcements created yet. Public pages remain untouched.
        </div>
      ) : (
        <div className="space-y-3">
          {announcements.map((ann) => (
            <div
              key={ann.id}
              className="rounded-2xl border border-white/12 bg-[#0d1017]/95 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#fde047]">
                    {ann.badgeLabel}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] uppercase ${
                      ann.isPublished
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        : 'bg-white/10 text-slate-400 border border-white/15'
                    }`}
                  >
                    {ann.isPublished ? 'Published Live' : 'Draft Hidden'}
                  </span>
                </div>
                <p className="text-sm font-bold text-white">{ann.title}</p>
                <p className="text-xs text-slate-300">{ann.message}</p>
              </div>

              {canWrite && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEditAnnouncement(ann)}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyKey === ann.id}
                    onClick={() => void togglePublish(ann)}
                    className="min-h-[36px] rounded-lg border border-[#f5c518]/40 bg-[#f5c518]/12 px-3 text-xs font-semibold text-[#fde047] cursor-pointer hover:bg-[#f5c518]/20"
                  >
                    {ann.isPublished ? 'Unpublish' : 'Publish'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(ann)}
                    aria-label={`Delete ${ann.title}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-500/35 bg-red-500/10 text-red-300 hover:bg-red-500/20 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Existing Supported Dev Blog / Studio News Cards */}
      <div className="rounded-2xl border border-white/12 bg-[#0d1017]/95 p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Newspaper className="w-4 h-4 text-[#fde047]" />
          <h3 className="font-display text-xl font-bold uppercase text-white">
            Dev Blog / Studio News Entries
          </h3>
        </div>
        <p className="text-xs text-slate-400">
          Update existing Dev Blog headlines or captions while preserving artwork, categories, and default multi-language content when disabled.
        </p>

        <div className="space-y-3">
          {SITE_CONFIG.devBlogPreviews.map((base) => {
            const edit = devBlogEdits[base.id] ?? {
              tag: base.tag,
              title: base.title,
              caption: base.caption,
              isEnabled: false,
            };
            return (
              <div
                key={base.id}
                className="rounded-xl border border-white/10 bg-[#07080b]/80 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[#fde047]">
                    {base.id} ({base.categoryLabel})
                  </span>
                  <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!canWrite}
                      checked={edit.isEnabled}
                      onChange={(e) =>
                        setDevBlogEdits((prev) => ({
                          ...prev,
                          [base.id]: { ...edit, isEnabled: e.target.checked },
                        }))
                      }
                    />
                    <span>{edit.isEnabled ? 'Custom News Live' : 'Using Default Copy'}</span>
                  </label>
                </div>

                {canWrite && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        value={edit.tag}
                        onChange={(e) =>
                          setDevBlogEdits((prev) => ({
                            ...prev,
                            [base.id]: { ...edit, tag: e.target.value },
                          }))
                        }
                        placeholder="Tag (e.g. DEVLOG // POLICE)"
                        className="rounded-lg border border-white/15 bg-[#0d1017] px-3 py-2 text-xs font-mono text-white"
                      />
                      <input
                        type="text"
                        value={edit.title}
                        onChange={(e) =>
                          setDevBlogEdits((prev) => ({
                            ...prev,
                            [base.id]: { ...edit, title: e.target.value },
                          }))
                        }
                        placeholder="News title"
                        className="sm:col-span-2 rounded-lg border border-white/15 bg-[#0d1017] px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={edit.caption}
                      onChange={(e) =>
                        setDevBlogEdits((prev) => ({
                          ...prev,
                          [base.id]: { ...edit, caption: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-white/15 bg-[#0d1017] px-3 py-2 text-xs text-white"
                    />
                    <div className="flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setRevertNewsId(base.id)}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 text-xs text-slate-300 hover:bg-white/10 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Revert Default</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyKey === `news-${base.id}`}
                        onClick={() => void saveDevBlogItem(base.id)}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#f5c518] px-3.5 text-xs font-bold text-[#07080b] cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Save News Entry</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Controlled Editable Existing Slots */}
      <div className="rounded-2xl border border-white/12 bg-[#0d1017]/95 p-5 sm:p-6 space-y-4">
        <h3 className="font-display text-xl font-bold uppercase text-white">
          Protected Existing Slot Overrides
        </h3>
        <div className="space-y-3">
          {overrides.map((ovr) => {
            const edit = overrideEdits[ovr.key] ?? {
              valueText: ovr.valueText,
              isEnabled: ovr.isEnabled,
            };
            return (
              <div
                key={ovr.key}
                className="rounded-xl border border-white/10 bg-[#07080b]/80 p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-white">{ovr.label}</p>
                    <p className="font-mono text-[10px] text-slate-400">
                      Key: {ovr.key} &bull; Section: {ovr.section}
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!canWrite}
                      checked={edit.isEnabled}
                      onChange={(e) =>
                        setOverrideEdits((prev) => ({
                          ...prev,
                          [ovr.key]: { ...edit, isEnabled: e.target.checked },
                        }))
                      }
                    />
                    <span>{edit.isEnabled ? 'Override Active' : 'Use Default Translation'}</span>
                  </label>
                </div>

                {canWrite && (
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="text"
                      value={edit.valueText}
                      onChange={(e) =>
                        setOverrideEdits((prev) => ({
                          ...prev,
                          [ovr.key]: { ...edit, valueText: e.target.value },
                        }))
                      }
                      className="flex-1 min-h-[38px] rounded-lg border border-white/15 bg-[#0d1017] px-3 text-xs text-white"
                    />
                    <button
                      type="button"
                      disabled={busyKey === ovr.key}
                      onClick={() => void saveOverride(ovr.key)}
                      className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-[#f5c518] px-4 text-xs font-bold text-[#07080b] cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Save Slot</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Website Announcement?"
        description={`Permanently delete announcement "${deleteTarget?.title ?? ''}"?`}
        confirmLabel="Delete Announcement"
        tone="danger"
        busy={busyKey !== null}
        onConfirm={() => void confirmDeleteAnnouncement()}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={revertNewsId !== null}
        title="Revert News Item to Default?"
        description={`Remove the custom CMS override for "${revertNewsId ?? ''}" so the original site text displays?`}
        confirmLabel="Revert to Default"
        tone="warning"
        busy={busyKey !== null}
        onConfirm={() => void confirmRevertNews()}
        onCancel={() => setRevertNewsId(null)}
      />
    </div>
  );
}
