import { Suspense } from "react";
import type { Metadata } from "next";
import { getActiveCategories, getProductListing } from "@/server/catalog.queries";
import { ProductCard } from "@/components/catalog/ProductCard";
import { CategoryFilter } from "@/components/catalog/CategoryFilter";
import { EmptyState } from "@/components/catalog/EmptyState";
import { SiteShell } from "@/components/layout/SiteShell";
import { AnimatedContainer } from "@/components/ui/AnimatedContainer";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Our Collection — StitchIT",
  description:
    "Browse our curated collection of premium tailored garments. Custom stitched, delivered to your doorstep.",
};

type ProductsPageProps = {
  searchParams: Promise<{
    categoryId?: string;
    page?: string;
  }>;
};

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const params = await searchParams;
  const currentPage = params.page ? parseInt(params.page, 10) : 1;

  // Parallel data fetching — categories + products
  const [categories, productResult] = await Promise.all([
    getActiveCategories(),
    getProductListing({
      categoryId: params.categoryId,
      page: isNaN(currentPage) ? 1 : currentPage,
      limit: 20,
    }),
  ]);

  const { items: products, pagination } = productResult;

  return (
    <SiteShell>
      {/* Page header banner with weave background */}
      <div className="relative overflow-hidden border-b border-stitch-border/30 dark:border-stitch-border/10 bg-stitch-cream/20 dark:bg-stitch-cream/2 mb-10 border-t-[0.5px]">
        {/* Weave pattern */}
        <div className="absolute inset-0 bg-stitch-weave pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-stitch-surface to-transparent pointer-events-none" />
        
        <AnimatedContainer type="stagger-fade-up" className="px-8 md:px-16 pt-20 pb-20 max-w-[1400px] mx-auto relative z-10">
          <div className="text-[11px] font-bold text-stitch-gold uppercase tracking-[3px] mb-3 flex items-center gap-2">
            <span className="w-8 h-[1px] bg-stitch-gold" />
            <span>Exquisite Tailoring</span>
          </div>
          <h1 className="font-heading text-4xl md:text-6xl font-light text-stitch-ink tracking-tight mb-4">
            The Atelier Collection
          </h1>
          <p className="text-sm md:text-base text-stitch-muted max-w-xl leading-relaxed font-medium">
            Browse our curated selection of premium garments. Each piece is meticulously mapped, hand-cut, and bespoke stitched to your exact measurements by master artisans.
          </p>
        </AnimatedContainer>
      </div>

      {/* Category filter */}
      <AnimatedContainer type="fade-in" delay={250} className="px-8 md:px-16 pb-8 max-w-[1400px] mx-auto">
        <Suspense
          fallback={
            <div className="flex gap-2.5">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-10 w-24 rounded-full bg-stitch-cream animate-pulse"
                />
              ))}
            </div>
          }
        >
          <CategoryFilter categories={categories} />
        </Suspense>
      </AnimatedContainer>

      {/* Product grid */}
      <div className="px-8 md:px-16 pb-16 max-w-[1400px] mx-auto">
        {products.length > 0 ? (
          <>
            <AnimatedContainer
              type="stagger-fade-up"
              staggerDelay={80}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            >
              {products.map((product) => (
                <ProductCard key={product.id} {...product} />
              ))}
            </AnimatedContainer>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-center gap-4 mt-12">
                {pagination.page > 1 && (
                  <Link
                    href={`/products?${new URLSearchParams({
                      ...(params.categoryId
                        ? { categoryId: params.categoryId }
                        : {}),
                      page: String(pagination.page - 1),
                    }).toString()}`}
                    className="inline-flex items-center gap-2 rounded-full border border-stitch-border dark:border-stitch-border/30 bg-white dark:bg-stitch-cream/40 px-6 py-3 text-sm font-medium text-stitch-ink transition-all duration-200 hover:border-stitch-ink-dark hover:-translate-y-0.5"
                  >
                    ← Previous
                  </Link>
                )}

                <span className="text-sm text-stitch-muted">
                  Page {pagination.page} of {pagination.totalPages}
                </span>

                {pagination.page < pagination.totalPages && (
                  <Link
                    href={`/products?${new URLSearchParams({
                      ...(params.categoryId
                        ? { categoryId: params.categoryId }
                        : {}),
                      page: String(pagination.page + 1),
                    }).toString()}`}
                    className="inline-flex items-center gap-2 rounded-full bg-stitch-ink-dark text-white dark:bg-stitch-gold dark:text-stitch-ink-dark px-6 py-3 text-sm font-medium transition-all duration-200 hover:bg-stitch-gold-dark hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    Next →
                  </Link>
                )}
              </div>
            )}
          </>
        ) : (
          <EmptyState
            icon="👗"
            title="No Products Found"
            description="We're adding new pieces to our collection every day. Check back soon or browse a different category."
            ctaLabel="View All Products"
            ctaHref="/products"
          />
        )}
      </div>
    </SiteShell>
  );
}
