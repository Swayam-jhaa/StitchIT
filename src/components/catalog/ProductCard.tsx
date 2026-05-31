import Link from "next/link";
import { PriceDisplay } from "./PriceDisplay";
import { SafeImage } from "@/components/ui/SafeImage";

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
      className="group block bg-white/80 dark:bg-stitch-cream/40 border border-stitch-border dark:border-stitch-border/30 rounded-2xl overflow-hidden transition-all duration-500 hover:-translate-y-1.5 hover:shadow-gold-glow hover:border-stitch-gold/40 backdrop-blur-md"
    >
      {/* Image / Placeholder — matches .garment-preview */}
      <div className="relative w-full h-52 overflow-hidden">
        <SafeImage
          src={firstImageUrl}
          alt={firstImageAlt || name}
          fill
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-110"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
        />

        {/* Featured badge */}
        {isFeatured && (
          <div className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-stitch-ink-dark/80 dark:bg-stitch-gold-dark/95 backdrop-blur-sm text-white px-3 py-1 text-[10px] font-semibold tracking-wide uppercase border border-white/10 shadow-sm">
            ✦ Featured
          </div>
        )}
      </div>

      {/* Card body — matches hero-card-main content layout */}
      <div className="p-5">
        {/* Category pill — matches .tag-pill */}
        {categoryName && (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-stitch-cream/60 dark:bg-stitch-gold/10 border border-stitch-gold-light/40 dark:border-stitch-gold/20 px-3 py-1 text-[11px] font-medium text-stitch-gold-dark dark:text-stitch-gold mb-2 transition-colors">
            ✓ {categoryName}
          </div>
        )}

        {/* Product name — matches serif heading style */}
        <h3 className="font-heading text-lg font-medium text-stitch-ink leading-snug mb-1.5 tracking-tight group-hover:text-stitch-gold-dark dark:group-hover:text-stitch-gold transition-colors">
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
        <div className="flex items-center justify-between text-xs text-stitch-muted border-t border-stitch-border/30 pt-3 mt-1">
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
