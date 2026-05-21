import Link from "next/link";
import Image from "next/image";
import { PriceDisplay } from "./PriceDisplay";

type ProductCardProps = {
  id: string;
  name: string;
  slug: string;
  pricingType: string;
  basePrice: number | null;
  minPrice: number | null;
  maxPrice: number | null;
  deliveryDaysMin: number | null;
  deliveryDaysMax: number | null;
  categoryName: string | null;
  firstImageUrl: string | null;
  firstImageAlt: string | null;
  variantCount: number;
  isFeatured: boolean;
};

/**
 * ProductCard — Server Component.
 *
 * Visual design faithfully adapted from the reference HTML:
 * - `.hero-card-main` card structure (white bg, border, rounded-2xl, shadow)
 * - `.garment-preview` gradient placeholder
 * - `.tag-pill` category badge
 * - Serif heading (Cormorant Garamond) for product name
 * - Gold-dark price styling
 * - `.step-card:hover` lift effect (translateY(-4px), elevated shadow)
 */
export function ProductCard({
  name,
  slug,
  pricingType,
  basePrice,
  minPrice,
  maxPrice,
  deliveryDaysMin,
  deliveryDaysMax,
  categoryName,
  firstImageUrl,
  firstImageAlt,
  variantCount,
  isFeatured,
}: ProductCardProps) {
  return (
    <Link
      href={`/products/${slug}`}
      className="group block bg-white border border-stitch-border rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_40px_rgba(0,0,0,0.06)]"
    >
      {/* Image / Placeholder — matches .garment-preview */}
      <div className="relative w-full h-52 overflow-hidden">
        {firstImageUrl ? (
          <Image
            src={firstImageUrl}
            alt={firstImageAlt || name}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-stitch-cream to-stitch-gold-light text-5xl">
            ✂️
          </div>
        )}

        {/* Featured badge */}
        {isFeatured && (
          <div className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-stitch-ink text-white px-3 py-1 text-[11px] font-semibold tracking-wide uppercase">
            ✦ Featured
          </div>
        )}
      </div>

      {/* Card body — matches hero-card-main content layout */}
      <div className="p-5">
        {/* Category pill — matches .tag-pill */}
        {categoryName && (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-stitch-cream border border-stitch-gold-light px-3 py-1 text-[11px] font-medium text-stitch-gold-dark mb-2">
            ✓ {categoryName}
          </div>
        )}

        {/* Product name — matches serif heading style */}
        <h3 className="font-heading text-lg font-medium text-stitch-ink leading-snug mb-1.5 tracking-tight">
          {name}
        </h3>

        {/* Price + delivery row */}
        <div className="flex items-center justify-between mb-3">
          <PriceDisplay
            pricingType={pricingType}
            basePrice={basePrice}
            minPrice={minPrice}
            maxPrice={maxPrice}
          />
        </div>

        {/* Footer meta — delivery estimate + variant count */}
        <div className="flex items-center justify-between text-xs text-stitch-muted">
          {deliveryDaysMin !== null && deliveryDaysMax !== null ? (
            <span className="inline-flex items-center gap-1">
              📦 {deliveryDaysMin}–{deliveryDaysMax} days
            </span>
          ) : deliveryDaysMin !== null ? (
            <span className="inline-flex items-center gap-1">
              📦 {deliveryDaysMin} days
            </span>
          ) : (
            <span />
          )}

          {variantCount > 0 && (
            <span className="inline-flex items-center gap-1">
              🎨 {variantCount} {variantCount === 1 ? "color" : "colors"}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
