import { Check, Eye, ShoppingBag } from 'lucide-react';
import { formatSampleUsd, GE_COIN_ASSETS, type ShopProduct } from '../../config/shop';
import type { ShopTranslations } from '../../i18n/shopTranslations';

interface ProductCardProps {
  product: ShopProduct;
  t: ShopTranslations;
  cartQuantity: number;
  justAdded: boolean;
  onAddToCart: (product: ShopProduct) => void;
  onViewDetails: (product: ShopProduct) => void;
}

export function ProductCard({
  product,
  t,
  cartQuantity,
  justAdded,
  onAddToCart,
  onViewDetails,
}: ProductCardProps) {
  return (
    <article
      className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-[#0d1017]/95 transition-all duration-300 hover:-translate-y-0.5 ${
        product.featured
          ? 'border-[#f5c518]/35 shadow-[0_14px_42px_rgba(245,197,24,0.08)] hover:border-[#f5c518]/60'
          : 'border-white/10 hover:border-white/25'
      }`}
    >
      {product.featured && (
        <div className="pointer-events-none absolute top-0 inset-x-6 h-[2px] z-10 bg-gradient-to-r from-transparent via-[#f5c518] to-transparent" />
      )}

      {/* Product Visual */}
      <button
        type="button"
        onClick={() => onViewDetails(product)}
        aria-label={`${product.name} — ${t.viewDetails}`}
        className="relative aspect-[16/10] w-full overflow-hidden bg-[#07080b] text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f5c518]"
      >
        <img
          src={product.image}
          alt={product.imageAlt}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0d1017] via-transparent to-[#07080b]/45" />

        {/* Top Badges */}
        <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-[#f5c518]/45 bg-[#07080b]/85 backdrop-blur-md px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#fde047]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#f5c518]" />
            {t.placeholderBadge}
          </span>

          <span className="rounded-full border border-white/15 bg-[#07080b]/80 backdrop-blur-md px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-slate-200">
            {t.categories[product.category]}
          </span>
        </div>

        {/* Bottom Coin Pill (if package includes GE Coins) */}
        {product.geCoinsIncluded && (
          <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-[#f5c518]/40 bg-[#07080b]/90 backdrop-blur-md px-2.5 py-1">
            <img
              src={GE_COIN_ASSETS.iconWebp}
              alt=""
              aria-hidden="true"
              className="h-4 w-4 rounded-full object-contain"
            />
            <span className="font-mono text-[11px] font-bold text-[#fde047]">
              {product.geCoinsIncluded.toLocaleString()} GE
            </span>
          </div>
        )}
      </button>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {product.badgeLabel && (
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                {product.badgeLabel}
              </p>
            )}
            <h3 className="mt-1 font-display text-2xl font-bold uppercase tracking-tight text-white leading-tight group-hover:text-[#fde047] transition-colors">
              {product.name}
            </h3>
          </div>
        </div>

        <p className="mt-2.5 flex-1 text-sm text-slate-300 leading-relaxed">
          {product.shortDescription}
        </p>

        {/* Placeholder Pricing Block */}
        <div className="mt-5 pt-4 border-t border-white/10">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <span className="font-mono text-xl sm:text-2xl font-bold text-white">
                {formatSampleUsd(product.samplePriceUsd)}
              </span>
              <span className="ml-2 font-mono text-[10px] uppercase tracking-wider text-[#fde047]">
                {t.samplePriceTag}
              </span>
            </div>
            <span className="font-mono text-[11px] text-slate-400">
              {product.platforms}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">{t.tbdLabel}</p>

          {/* Card Actions */}
          <div className="mt-4 grid grid-cols-12 gap-2.5">
            <button
              type="button"
              onClick={() => onViewDetails(product)}
              className="col-span-5 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 text-xs sm:text-sm font-semibold text-slate-100 hover:border-white/30 hover:bg-white/[0.08] cursor-pointer transition-colors"
            >
              <Eye className="w-4 h-4 text-slate-300 shrink-0" />
              <span className="truncate">{t.viewDetails}</span>
            </button>

            <button
              type="button"
              onClick={() => onAddToCart(product)}
              className={`col-span-7 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs sm:text-sm font-bold cursor-pointer transition-all ${
                justAdded
                  ? 'bg-emerald-500 text-[#07080b] shadow-[0_8px_24px_rgba(16,185,129,0.28)]'
                  : 'bg-gradient-to-r from-[#fde047] via-[#f5c518] to-[#eab308] text-[#07080b] shadow-[0_8px_24px_rgba(245,197,24,0.2)] hover:brightness-105 active:scale-[0.99]'
              }`}
            >
              {justAdded ? (
                <>
                  <Check className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t.addedToCart}</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    {cartQuantity > 0 ? `${t.inCartQty} (${cartQuantity})` : t.addToCart}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
