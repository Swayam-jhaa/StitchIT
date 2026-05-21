import { type PricingType } from "@/generated/prisma";

/**
 * Formats a number as Indian Rupees (₹).
 */
function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

type PriceDisplayProps = {
  pricingType: PricingType | string;
  basePrice: number | null;
  minPrice: number | null;
  maxPrice: number | null;
  className?: string;
};

/**
 * PriceDisplay — renders price based on the product's pricing type.
 * Matches the reference's serif price styling (font-family: Cormorant Garamond).
 */
export function PriceDisplay({
  pricingType,
  basePrice,
  minPrice,
  maxPrice,
  className = "",
}: PriceDisplayProps) {
  switch (pricingType) {
    case "fixed":
      return (
        <span
          className={`font-heading text-lg font-semibold text-stitch-gold-dark ${className}`}
        >
          {basePrice !== null ? formatINR(basePrice) : "Price unavailable"}
        </span>
      );

    case "range":
      return (
        <span
          className={`font-heading text-lg font-semibold text-stitch-gold-dark ${className}`}
        >
          {minPrice !== null && maxPrice !== null
            ? `${formatINR(minPrice)} – ${formatINR(maxPrice)}`
            : "Price unavailable"}
        </span>
      );

    case "quote_required":
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full bg-stitch-cream border border-stitch-gold-light px-3 py-1 text-xs font-medium text-stitch-gold-dark ${className}`}
        >
          ✦ Get Quote
        </span>
      );

    default:
      return (
        <span className={`text-sm text-stitch-muted ${className}`}>
          Contact for price
        </span>
      );
  }
}
