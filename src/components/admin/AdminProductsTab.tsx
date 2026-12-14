import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Edit3,
  PackageOpen,
  Plus,
  Power,
  ShieldAlert,
} from 'lucide-react';
import { formatSampleUsd } from '../../config/shop';
import {
  apiAdminCreateProduct,
  apiAdminDisableProduct,
  apiAdminListProducts,
  apiAdminUpdateProduct,
  type AdminProductItem,
} from '../../lib/api';
import { ConfirmDialog } from './ConfirmDialog';

interface AdminProductsTabProps {
  canWrite: boolean;
}

export function AdminProductsTab({ canWrite }: AdminProductsTabProps) {
  const [products, setProducts] = useState<AdminProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const [editing, setEditing] = useState<AdminProductItem | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [category, setCategory] = useState<'currency' | 'vip' | 'items' | 'digital'>('currency');
  const [priceUsd, setPriceUsd] = useState('4.99');
  const [geCoins, setGeCoins] = useState('');
  const [badgeLabel, setBadgeLabel] = useState('PLACEHOLDER');
  const [shortDesc, setShortDesc] = useState('');
  const [fullDesc, setFullDesc] = useState('');
  const [includesLines, setIncludesLines] = useState('');
  const [imageUrl, setImageUrl] = useState('/images/shop/ge-coin-starter.webp');
  const [sortOrder, setSortOrder] = useState('90');
  const [featured, setFeatured] = useState(false);

  const [disableTarget, setDisableTarget] = useState<AdminProductItem | null>(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiAdminListProducts();
      setProducts(res.products);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const resetForm = () => {
    setName('');
    setSlug('');
    setCategory('currency');
    setPriceUsd('4.99');
    setGeCoins('');
    setBadgeLabel('PLACEHOLDER');
    setShortDesc('');
    setFullDesc('');
    setIncludesLines('Placeholder allocation pending Bort Studios approval');
    setImageUrl('/images/shop/ge-coin-starter.webp');
    setSortOrder('90');
    setFeatured(false);
  };

  const openEdit = (p: AdminProductItem) => {
    setShowCreate(false);
    setEditing(p);
    setName(p.name);
    setSlug(p.slug);
    setCategory(p.category);
    setPriceUsd(p.samplePriceUsd.toFixed(2));
    setGeCoins(p.geCoinsIncluded !== undefined ? String(p.geCoinsIncluded) : '');
    setBadgeLabel(p.badgeLabel ?? '');
    setShortDesc(p.shortDescription);
    setFullDesc(p.fullDescription);
    setIncludesLines(p.includes.join('\n'));
    setImageUrl(p.image);
    setSortOrder(String(p.sortOrder));
    setFeatured(p.featured);
    setError('');
    setSuccess('');
  };

  const openCreate = () => {
    setEditing(null);
    resetForm();
    setShowCreate(true);
    setError('');
    setSuccess('');
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!canWrite) return;
    const cents = Math.round(Number(priceUsd) * 100);
    if (!Number.isFinite(cents) || cents < 0) {
      setError('Enter a valid non-negative USD sample price.');
      return;
    }

    const parsedIncludes = includesLines
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 10);

    setBusyId('form');
    setError('');
    setSuccess('');
    try {
      if (editing) {
        await apiAdminUpdateProduct(editing.id, {
          name,
          category,
          shortDescription: shortDesc,
          fullDescription: fullDesc.trim() || shortDesc,
          includes: parsedIncludes,
          samplePriceCents: cents,
          geCoinsIncluded: geCoins.trim() ? Number(geCoins) : null,
          badgeLabel,
          imageUrl,
          sortOrder: Number(sortOrder),
          featured,
        });
        setSuccess(`Saved updates to "${name}". Live public shop reflects changes immediately.`);
        setEditing(null);
      } else {
        await apiAdminCreateProduct({
          slug: slug || name,
          category,
          name,
          shortDescription: shortDesc,
          fullDescription: fullDesc.trim() || shortDesc,
          includes: parsedIncludes,
          samplePriceCents: cents,
          geCoinsIncluded: geCoins.trim() ? Number(geCoins) : null,
          badgeLabel,
          imageUrl,
          featured,
          isActive: true,
          sortOrder: Number(sortOrder),
        });
        setSuccess(`Created product "${name}". It is now live on the public Web Shop.`);
        setShowCreate(false);
      }
      resetForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleEnable = async (product: AdminProductItem) => {
    if (product.isActive) {
      setDisableTarget(product);
      return;
    }
    setBusyId(product.id);
    setError('');
    setSuccess('');
    try {
      await apiAdminUpdateProduct(product.id, { isActive: true });
      setSuccess(`Re-enabled "${product.name}" on the public Web Shop.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to enable product.');
    } finally {
      setBusyId(null);
    }
  };

  const confirmDisable = async () => {
    if (!disableTarget) return;
    const disabledName = disableTarget.name;
    setBusyId(disableTarget.id);
    setError('');
    setSuccess('');
    try {
      await apiAdminDisableProduct(disableTarget.id);
      setDisableTarget(null);
      setSuccess(`Disabled "${disabledName}" on public storefront cleanly.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to disable product.');
    } finally {
      setBusyId(null);
    }
  };

  const shiftOrder = async (p: AdminProductItem, delta: number) => {
    if (!canWrite) return;
    setBusyId(p.id);
    setError('');
    setSuccess('');
    try {
      await apiAdminUpdateProduct(p.id, { sortOrder: p.sortOrder + delta });
      setSuccess(`Updated catalog display priority for "${p.name}".`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update sort order.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white">
            Product Management
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Approved changes immediately sync to the public `/shop` D1 catalog while keeping historical orders safe.
          </p>
        </div>

        {canWrite && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-4 text-xs sm:text-sm font-bold text-[#07080b] cursor-pointer hover:brightness-105"
          >
            <Plus className="w-4 h-4" />
            <span>New Placeholder Product</span>
          </button>
        )}
      </div>

      {!canWrite && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-400/10 p-3.5 text-xs text-amber-200">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>Read-only access: your staff role does not permit modifying catalog products.</span>
        </div>
      )}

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

      {(showCreate || editing) && canWrite && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-[#f5c518]/35 bg-[#0d1017] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-bold uppercase text-[#fde047]">
              {editing ? `Editing: ${editing.name}` : 'Create Shop Product'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setShowCreate(false);
                setEditing(null);
              }}
              className="text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Close Form
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block font-mono text-[10px] uppercase text-slate-300 mb-1">
                Product Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#07080b] px-3 py-2 text-sm text-white"
              />
            </div>

            {!editing && (
              <div>
                <label className="block font-mono text-[10px] uppercase text-slate-300 mb-1">
                  URL Slug
                </label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="e.g. season-pack-beta"
                  className="w-full rounded-xl border border-white/15 bg-[#07080b] px-3 py-2 text-sm text-white"
                />
              </div>
            )}

            <div>
              <label className="block font-mono text-[10px] uppercase text-slate-300 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as 'currency' | 'vip' | 'items' | 'digital')
                }
                className="w-full rounded-xl border border-white/15 bg-[#07080b] px-3 py-2 text-sm text-white"
              >
                <option value="currency">GE Currency</option>
                <option value="vip">VIP Packages</option>
                <option value="items">In-Game Items</option>
                <option value="digital">Digital Products</option>
              </select>
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase text-slate-300 mb-1">
                Sample Price (USD)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={priceUsd}
                onChange={(e) => setPriceUsd(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#07080b] px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase text-slate-300 mb-1">
                GE Coins (Optional)
              </label>
              <input
                type="number"
                min="0"
                value={geCoins}
                onChange={(e) => setGeCoins(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#07080b] px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase text-slate-300 mb-1">
                Badge Label
              </label>
              <input
                type="text"
                value={badgeLabel}
                onChange={(e) => setBadgeLabel(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#07080b] px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase text-slate-300 mb-1">
                Image Path / HTTPS URL
              </label>
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#07080b] px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase text-slate-300 mb-1">
                Sort Order
              </label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#07080b] px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                />
                <span>Featured Highlight</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-[10px] uppercase text-slate-300 mb-1">
                Short Card Description (10-260 chars)
              </label>
              <textarea
                rows={2}
                required
                value={shortDesc}
                onChange={(e) => setShortDesc(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#07080b] px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase text-slate-300 mb-1">
                Detailed Modal Description
              </label>
              <textarea
                rows={2}
                value={fullDesc}
                onChange={(e) => setFullDesc(e.target.value)}
                placeholder="Defaults to short description if omitted..."
                className="w-full rounded-xl border border-white/15 bg-[#07080b] px-3 py-2 text-sm text-white placeholder:text-slate-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase text-slate-300 mb-1">
              Included Items (One per line)
            </label>
            <textarea
              rows={3}
              value={includesLines}
              onChange={(e) => setIncludesLines(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#07080b] px-3 py-2 text-xs font-mono text-white"
            />
          </div>

          <button
            type="submit"
            disabled={busyId === 'form'}
            className="min-h-[42px] rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-6 text-xs sm:text-sm font-bold text-[#07080b] cursor-pointer"
          >
            {busyId === 'form' ? 'Saving...' : editing ? 'Save Product Changes' : 'Create Product'}
          </button>
        </form>
      )}

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-20 rounded-xl border border-white/10 bg-[#0d1017]" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0d1017] p-8 text-center space-y-2">
          <PackageOpen className="mx-auto w-8 h-8 text-slate-400" />
          <p className="text-sm font-semibold text-white">No catalog products stored yet</p>
          <p className="text-xs text-slate-400">
            Create a product above to populate the D1 Web Shop catalog.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {products.map((p) => (
            <div
              key={p.id}
              className={`rounded-2xl border p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                p.isActive
                  ? 'border-white/12 bg-[#0d1017]/95'
                  : 'border-white/5 bg-[#0d1017]/45 opacity-70'
              }`}
            >
              <div className="flex items-center gap-4 min-w-0">
                <img
                  src={p.image}
                  alt={p.imageAlt}
                  className="h-14 w-20 shrink-0 rounded-lg object-cover border border-white/10"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-white text-sm sm:text-base truncate">
                      {p.name}
                    </h3>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] uppercase ${
                        p.isActive
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-white/10 text-slate-400 border border-white/15'
                      }`}
                    >
                      {p.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </div>
                  <p className="font-mono text-xs text-slate-400 mt-0.5">
                    {p.category} &bull; {formatSampleUsd(p.samplePriceUsd)} &bull; Order:{' '}
                    {p.sortOrder}
                  </p>
                </div>
              </div>

              {canWrite && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === p.id}
                    onClick={() => void shiftOrder(p, -10)}
                    aria-label={`Move ${p.name} up`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 bg-white/5 text-slate-300 hover:bg-white/10 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={busyId === p.id}
                    onClick={() => void shiftOrder(p, 10)}
                    aria-label={`Move ${p.name} down`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 bg-white/5 text-slate-300 hover:bg-white/10 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === p.id}
                    onClick={() => void handleToggleEnable(p)}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold cursor-pointer ${
                      p.isActive
                        ? 'border border-red-500/35 bg-red-500/10 text-red-200 hover:bg-red-500/20'
                        : 'border border-emerald-500/35 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{p.isActive ? 'Disable' : 'Enable'}</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={disableTarget !== null}
        title="Disable Storefront Product?"
        description={`Disabling "${disableTarget?.name ?? ''}" removes it from public checkout while keeping historical orders intact.`}
        confirmLabel="Disable Product"
        tone="danger"
        busy={busyId !== null}
        onConfirm={() => void confirmDisable()}
        onCancel={() => setDisableTarget(null)}
      />
    </div>
  );
}
