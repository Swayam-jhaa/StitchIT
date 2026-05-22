import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { getProductBySlug } from "@/server/catalog.queries";
import { PriceDisplay } from "@/components/catalog/PriceDisplay";
import { SiteShell } from "@/components/layout/SiteShell";
import { ProductInteractiveSection } from "./ProductInteractiveSection";

type ProductDetailPageProps = {
  params: Promise<{ id: string }>;
};

/**
 * Generates dynamic metadata for SEO.
 */
export async function generateMetadata({
  params,
}: ProductDetailPageProps): Promise<Metadata> {
  const { id: slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    return { title: "Product Not Found — StitchIT" };
  }

  return {
    title: `${product.name} — StitchIT`,
    description:
      product.shortDescription ||
      product.description ||
      `Shop ${product.name} on StitchIT. Premium tailored garments delivered to your doorstep.`,
  };
}

/**
 * Product Detail Page — RSC.
 *
 * Layout and styling faithfully adapted from the reference HTML:
 * - Nav: `.nav` bar with logo + links
 * - Breadcrumb navigation
 * - Two-column layout: image gallery (left) + info panel (right)
 * - Color variant swatches styled as circles
 * - Delivery estimate badge matching `.hero-card-tag`
 * - Footer matching reference footer
 */
export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { id: slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  // All product images (product-level + variant-level)
  const allImages = product.images;
  const mainImage = allImages[0] ?? null;

  // Format delivery estimate
  const deliveryText =
    product.deliveryDaysMin !== null && product.deliveryDaysMax !== null
      ? `${product.deliveryDaysMin}–${product.deliveryDaysMax} days`
      : product.deliveryDaysMin !== null
        ? `${product.deliveryDaysMin} days`
        : null;

  return (
    <SiteShell>
      {/* Page content */}
      <div>
        {/* Breadcrumb */}
        <div className="px-8 md:px-16 pt-8 pb-4 max-w-[1400px] mx-auto">
          <nav className="flex items-center gap-2 text-sm text-stitch-muted">
            <Link
              href="/"
              className="hover:text-stitch-ink transition-colors"
            >
              Home
            </Link>
            <span className="text-stitch-border">→</span>
            <Link
              href="/products"
              className="hover:text-stitch-ink transition-colors"
            >
              Products
            </Link>
            <span className="text-stitch-border">→</span>
            <span className="text-stitch-ink font-medium">{product.name}</span>
          </nav>
        </div>

        {/* Product detail — two-column layout */}
        <div className="px-8 md:px-16 pb-16 max-w-[1400px] mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16">
            {/* LEFT: Image gallery */}
            <div className="flex flex-col gap-4">
              {/* Main image — matches .garment-preview */}
              <div className="relative w-full aspect-[4/5] rounded-2xl overflow-hidden border border-stitch-border bg-white">
                {mainImage ? (
                  <Image
                    src={mainImage.url}
                    alt={mainImage.altText || product.name}
                    fill
                    className="object-cover"
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    priority
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-stitch-cream to-stitch-gold-light text-7xl">
                    👗
                  </div>
                )}

                {/* Featured badge */}
                {product.isFeatured && (
                  <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-stitch-ink text-white px-4 py-1.5 text-xs font-semibold tracking-wide uppercase">
                    ✦ Featured
                  </div>
                )}
              </div>

              {/* Thumbnail strip */}
              {allImages.length > 1 && (
                <div className="flex gap-3 overflow-x-auto pb-1">
                  {allImages.map((img) => (
                    <div
                      key={img.id}
                      className="relative w-20 h-20 shrink-0 rounded-lg overflow-hidden border border-stitch-border bg-white cursor-pointer transition-all duration-200 hover:border-stitch-gold"
                    >
                      <Image
                        src={img.url}
                        alt={img.altText || product.name}
                        fill
                        className="object-cover"
                        sizes="80px"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* RIGHT: Product info panel */}
            <div className="flex flex-col">
              {/* Category badge — matches .tag-pill */}
              {product.category && (
                <div className="inline-flex self-start items-center gap-1.5 rounded-full bg-stitch-cream border border-stitch-gold-light px-4 py-1.5 text-xs font-medium text-stitch-gold-dark mb-4">
                  ✓ {product.category.name}
                </div>
              )}

              {/* Product name — matches .hero-title serif style */}
              <h1 className="font-heading text-3xl md:text-4xl font-light text-stitch-ink tracking-tight leading-tight mb-4">
                {product.name}
              </h1>

              {/* Short description */}
              {product.shortDescription && (
                <p className="text-base text-stitch-muted leading-relaxed mb-6">
                  {product.shortDescription}
                </p>
              )}

              {/* Price — matches serif gold styling */}
              <div className="mb-6">
                <PriceDisplay
                  pricingType={product.pricingType}
                  basePrice={product.basePrice}
                  minPrice={product.minPrice}
                  maxPrice={product.maxPrice}
                  className="text-2xl"
                />
              </div>

              {/* Delivery estimate — matches .hero-card-tag */}
              {deliveryText && (
                <div className="bg-stitch-ink text-white rounded-xl p-4 mb-6">
                  <div className="text-[11px] text-white/50 uppercase tracking-wide mb-1">
                    Delivery Estimate
                  </div>
                  <div className="text-[15px] font-semibold">
                    📦 {deliveryText}
                  </div>
                  <div className="text-[11px] text-white/50 mt-0.5">
                    After order confirmation
                  </div>
                </div>
              )}

              {/* Budget range if configured */}
              {product.budgetMin !== null && product.budgetMax !== null && (
                <div className="bg-stitch-cream border border-stitch-gold-light rounded-xl p-4 mb-6">
                  <div className="text-xs font-medium text-stitch-gold-dark mb-1">
                    💰 Budget Range
                  </div>
                  <div className="text-sm text-stitch-ink">
                    {new Intl.NumberFormat("en-IN", {
                      style: "currency",
                      currency: "INR",
                      minimumFractionDigits: 0,
                    }).format(product.budgetMin)}{" "}
                    –{" "}
                    {new Intl.NumberFormat("en-IN", {
                      style: "currency",
                      currency: "INR",
                      minimumFractionDigits: 0,
                    }).format(product.budgetMax)}
                  </div>
                </div>
              )}

              {/* Interactive Purchase Panel (Variant Selection, Measurement Profile Selection, Quantity & Buy) */}
              <ProductInteractiveSection product={product} />

              {/* Full description */}
              {product.description && (
                <div className="mt-4 pt-6 border-t border-stitch-border">
                  <h2 className="font-heading text-xl font-medium text-stitch-ink mb-3">
                    Details
                  </h2>
                  <div className="text-sm text-stitch-muted leading-relaxed whitespace-pre-line">
                    {product.description}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </SiteShell>
  );
}
