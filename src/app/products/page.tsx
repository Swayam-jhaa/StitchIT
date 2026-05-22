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
      {/* Page header — matches reference .section pattern */}
      <AnimatedContainer type="stagger-fade-up" className="px-8 md:px-16 pt-16 pb-8 max-w-[1400px] mx-auto">
        <div className="text-[11px] font-semibold text-stitch-gold-dark uppercase tracking-[2px] mb-4">
          Our Collection
        </div>
        <h1 className="font-heading text-4xl md:text-5xl font-light text-stitch-ink tracking-tight mb-4">
          Tailored for You
        </h1>
        <p className="text-base text-stitch-muted max-w-lg leading-relaxed">
          Browse our curated selection of premium garments. Each piece is crafted
          to your exact measurements by expert tailors.
        </p>
      </AnimatedContainer>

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
                    className="inline-flex items-center gap-2 rounded-full border border-stitch-border bg-white px-6 py-3 text-sm font-medium text-stitch-ink transition-all duration-200 hover:border-stitch-ink hover:-translate-y-0.5"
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
                    className="inline-flex items-center gap-2 rounded-full bg-stitch-ink text-white px-6 py-3 text-sm font-medium transition-all duration-200 hover:bg-stitch-gold-dark hover:-translate-y-0.5 hover:shadow-lg"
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
