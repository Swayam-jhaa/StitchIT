"use client";

import { useTransition, useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CategoryFilter } from "./CategoryFilter";
import { ProductCard } from "./ProductCard";
import { EmptyState } from "./EmptyState";
import type { ProductListItem } from "@/server/catalog.queries";

type ProductCatalogProps = {
  categories: { id: string; name: string; slug: string; parentId: string | null; description: string | null; sortOrder: number }[];
  products: ProductListItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

/**
 * ProductCatalog — fully client-side interactive wrapper.
 *
 * Uses React `useTransition` to drive `router.push` + `router.refresh`
 * when the user clicks a category pill or pagination button.
 *
 * IMPORTANT: Does NOT wrap children in AnimatedContainer.
 * AnimatedContainer uses `visibility:hidden` + a one-shot IntersectionObserver,
 * which causes children to stay invisible after React transition re-renders.
 * Instead we use the tw-animate-css enter animations which compose cleanly.
 */
export function ProductCatalog({ categories, products, pagination }: ProductCatalogProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const activeCategoryId = searchParams.get("categoryId");

  const handleCategorySelect = useCallback(
    (categoryId: string | null) => {
      const params = new URLSearchParams(searchParams.toString());

      if (categoryId) {
        params.set("categoryId", categoryId);
      } else {
        params.delete("categoryId");
      }

      // Reset to page 1 when changing category
      params.delete("page");

      startTransition(() => {
        router.push(`/products?${params.toString()}`);
        router.refresh();
      });
    },
    [router, searchParams]
  );

  const handlePageChange = useCallback(
    (page: number) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("page", String(page));

      startTransition(() => {
        router.push(`/products?${params.toString()}`);
        router.refresh();
      });
    },
    [router, searchParams]
  );

  // Build a stable key from the product IDs + page so React fully remounts the grid
  // when the server returns new data, ensuring fresh CSS animations every time.
  const gridKey = useMemo(
    () => `${activeCategoryId || "all"}-${pagination.page}-${products.length}`,
    [activeCategoryId, pagination.page, products.length]
  );

  return (
    <div className="w-full">
      {/* Category filter section */}
      <div className="px-8 md:px-16 pb-8 max-w-[1400px] mx-auto">
        <CategoryFilter
          categories={categories}
          activeCategoryId={activeCategoryId}
          onSelectCategory={handleCategorySelect}
          isPending={isPending}
        />
      </div>

      {/* Main product listing area */}
      <div className="relative px-8 md:px-16 pb-16 max-w-[1400px] mx-auto min-h-[400px]">
        {/* Loading Overlay */}
        {isPending && (
          <div className="absolute inset-0 flex items-center justify-center bg-stitch-surface/40 dark:bg-stitch-surface/30 backdrop-blur-[2px] z-20 rounded-2xl">
            <div className="flex flex-col items-center gap-3">
              <div className="relative w-12 h-12">
                <div className="absolute inset-0 rounded-full border-2 border-stitch-gold/20" />
                <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-stitch-gold border-r-stitch-gold animate-spin" />
              </div>
              <span className="text-xs font-bold text-stitch-gold uppercase tracking-[2px] animate-pulse">
                Loading Collection...
              </span>
            </div>
          </div>
        )}

        {products.length > 0 ? (
          <div
            className={`transition-opacity duration-300 ${isPending ? "opacity-30 pointer-events-none" : "opacity-100"}`}
          >
            {/* Product Grid — keyed so React remounts on data change, triggering fresh CSS animations */}
            <div
              key={gridKey}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            >
              {products.map((product, index) => (
                <div
                  key={product.id}
                  className="catalog-card-enter"
                  style={{ animationDelay: `${index * 70}ms` }}
                >
                  <ProductCard {...product} />
                </div>
              ))}
            </div>

            {/* Pagination Controls */}
            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-center gap-4 mt-12">
                {pagination.page > 1 && (
                  <button
                    onClick={() => handlePageChange(pagination.page - 1)}
                    disabled={isPending}
                    className="inline-flex items-center gap-2 rounded-full border border-stitch-border dark:border-stitch-border/30 bg-white dark:bg-stitch-cream/40 px-6 py-3 text-sm font-medium text-stitch-ink transition-all duration-200 hover:border-stitch-ink-dark hover:-translate-y-0.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    ← Previous
                  </button>
                )}

                <span className="text-sm text-stitch-muted font-medium">
                  Page {pagination.page} of {pagination.totalPages}
                </span>

                {pagination.page < pagination.totalPages && (
                  <button
                    onClick={() => handlePageChange(pagination.page + 1)}
                    disabled={isPending}
                    className="inline-flex items-center gap-2 rounded-full bg-stitch-ink-dark text-white dark:bg-stitch-gold dark:text-stitch-ink-dark px-6 py-3 text-sm font-medium transition-all duration-200 hover:bg-stitch-gold-dark hover:-translate-y-0.5 hover:shadow-lg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next →
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className={`transition-opacity duration-300 ${isPending ? "opacity-30 pointer-events-none" : "opacity-100"}`}>
            <EmptyState
              icon="👗"
              title="No Products Found"
              description="We're adding new pieces to our collection every day. Check back soon or browse a different category."
              ctaLabel="View All Products"
              ctaHref="/products"
            />
          </div>
        )}
      </div>
    </div>
  );
}
