"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

type CategoryItem = {
  id: string;
  name: string;
  slug: string;
};

type CategoryFilterProps = {
  categories: CategoryItem[];
};

/**
 * CategoryFilter — client-side interactive category pill filter.
 *
 * Visual design matches the reference's `.cat-card` and `.chip` patterns:
 * rounded pills, gold accent on active, smooth transitions.
 */
export function CategoryFilter({ categories }: CategoryFilterProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeCategoryId = searchParams.get("categoryId");

  const handleSelect = useCallback(
    (categoryId: string | null) => {
      const params = new URLSearchParams(searchParams.toString());

      if (categoryId) {
        params.set("categoryId", categoryId);
      } else {
        params.delete("categoryId");
      }

      // Reset to page 1 when changing category
      params.delete("page");

      router.push(`/products?${params.toString()}`);
    },
    [router, searchParams]
  );

  return (
    <div className="flex gap-2.5 overflow-x-auto pb-2 scrollbar-none">
      {/* "All" pill */}
      <button
        onClick={() => handleSelect(null)}
        className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-medium transition-all duration-200 border cursor-pointer ${
          !activeCategoryId
            ? "bg-stitch-ink-dark text-white border-stitch-ink-dark shadow-sm dark:bg-stitch-gold dark:text-stitch-ink-dark dark:border-stitch-gold"
            : "bg-white dark:bg-stitch-cream/40 text-stitch-muted border-stitch-border dark:border-stitch-border/30 hover:border-stitch-ink-dark hover:text-stitch-ink dark:hover:text-stitch-gold dark:hover:border-stitch-gold"
        }`}
      >
        All
      </button>

      {/* Category pills */}
      {categories.map((cat) => (
        <button
          key={cat.id}
          onClick={() => handleSelect(cat.id)}
          className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-medium transition-all duration-200 border cursor-pointer ${
            activeCategoryId === cat.id
              ? "bg-stitch-cream text-stitch-gold-dark border-stitch-gold-light dark:bg-stitch-gold/20 dark:text-stitch-gold dark:border-stitch-gold/40"
              : "bg-white dark:bg-stitch-cream/40 text-stitch-muted border-stitch-border dark:border-stitch-border/30 hover:border-stitch-gold hover:text-stitch-gold-dark dark:hover:text-stitch-gold hover:bg-stitch-cream"
          }`}
        >
          {cat.name}
        </button>
      ))}
    </div>
  );
}
