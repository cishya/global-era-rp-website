import { useEffect, useState } from 'react';
import { CheckCircle2, Lock, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { formatSampleUsd, GE_COIN_ASSETS, type ShopProduct } from '../../config/shop';
import type { ShopTranslations } from '../../i18n/shopTranslations';

interface ProductDetailModalProps {
  product: ShopProduct | null;
  t: ShopTranslations;
  onClose: () => void;
  onAddToCart: (product: ShopProduct, quantity: number) => void;
}

export function ProductDetailModal({
  product,
  t,
  onClose,
  onAddToCart,
}: ProductDetailModalProps) {
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setQuantity(1);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shop-product-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/15 bg-[#0d1017] shadow-[0_28px_90px_rgba(0,0,0,0.92)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 h-[2px] w-full bg-gradient-to-r from-[#f5c518] via-slate-300 to-transparent" />

        <button
          type="button"
          onClick={onClose}
          aria-label={t.closeModal}
          className="absolute top-3.5 right-3.5 z-20 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#07080b]/85 text-slate-200 hover:bg-white/10 hover:text-white cursor-pointer transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Left Visual Column */}
          <div className="md:col-span-5 bg-[#07080b] p-5 sm:p-6 flex flex-col justify-between border-b md:border-b-0 md:border-r border-white/10">
            <div>
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-white/10 bg-[#0d1017]">
                <img
                  src={product.image}
                  alt={product.imageAlt}
                  className="h-full w-full object-cover"
                />
                <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full border border-[#f5c518]/45 bg-[#07080b]/90 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#fde047]">
                  {t.placeholderBadge}
                </span>
              </div>

              <div className="mt-4 rounded-xl border border-white/10 bg-[#0d1017]/90 p-4 space-y-2.5">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
                  {t.specsTitle}
                </p>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">{t.deliveryLabel}</span>
                  <span className="font-medium text-slate-100 text-right">
                    {product.deliveryMethod}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">{t.platformLabel}</span>
                  <span className="font-mono text-slate-200">{product.platforms}</span>
                </div>

                {product.geCoinsIncluded && (
                  <div className="flex items-center justify-between text-xs pt-2 border-t border-white/10">
                    <span className="text-slate-400">{t.currencyUnitLabel}</span>
                    <span className="inline-flex items-center gap-1.5 font-mono font-bold text-[#fde047]">
                      <img
                        src={GE_COIN_ASSETS.iconWebp}
                        alt=""
                        aria-hidden="true"
                        className="h-4 w-4 rounded-full object-contain"
                      />
                      {product.geCoinsIncluded.toLocaleString()} GE
                    </span>
                  </div>
                )}
              </div>
            </div>

            <p className="mt-4 text-[11px] text-slate-400 leading-relaxed">
              {t.priceDisclaimer}
            </p>
          </div>

          {/* Right Info & Actions Column */}
          <div className="md:col-span-7 p-5 sm:p-7 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 pr-10">
                <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-slate-200">
                  {t.categories[product.category]}
                </span>
                {product.badgeLabel && (
                  <span className="rounded-full border border-[#f5c518]/35 bg-[#f5c518]/10 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#fde047]">
                    {product.badgeLabel}
                  </span>
                )}
              </div>

              <h2
                id="shop-product-detail-title"
                className="mt-3 font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-white leading-none"
              >
                {product.name}
              </h2>

              <div className="mt-4 flex flex-wrap items-baseline gap-2.5">
                <span className="font-mono text-3xl font-bold text-white">
                  {formatSampleUsd(product.samplePriceUsd)}
                </span>
                <span className="rounded-full border border-[#f5c518]/35 bg-[#f5c518]/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase text-[#fde047]">
                  {t.samplePriceTag}
                </span>
              </div>

              <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed">
                {product.fullDescription}
              </p>

              <div className="mt-6 rounded-xl border border-white/10 bg-[#07080b]/70 p-4 sm:p-5">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#fde047]">
                  {t.includesTitle}
                </p>
                <ul className="mt-3 space-y-2.5">
                  {product.includes.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-slate-200">
                      <CheckCircle2 className="w-4 h-4 text-[#fde047] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Bottom Controls */}
            <div className="mt-6 pt-5 border-t border-white/10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs uppercase tracking-wider text-slate-400">
                    {t.quantityLabel}
                  </span>
                  <div className="inline-flex items-center rounded-xl border border-white/15 bg-[#07080b] p-1">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-9 text-center font-mono text-sm font-bold text-white">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                      aria-label="Increase quantity"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <span className="font-mono text-sm text-slate-300">
                  {formatSampleUsd(product.samplePriceUsd * quantity)}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onAddToCart(product, quantity);
                    onClose();
                  }}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] px-5 text-sm font-bold text-[#07080b] shadow-[0_10px_28px_rgba(245,197,24,0.25)] hover:brightness-105 cursor-pointer transition-all"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{t.addToCart}</span>
                </button>

                <button
                  type="button"
                  disabled
                  title={t.buyDisabledNote}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.03] px-5 text-sm font-semibold text-slate-400 cursor-not-allowed opacity-75"
                >
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>{t.buyDemoBtn}</span>
                </button>
              </div>

              <p className="text-center sm:text-left text-[11px] text-slate-400">
                {t.buyDisabledNote}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
