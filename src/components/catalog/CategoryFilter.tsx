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
            ? "bg-stitch-ink text-white border-stitch-ink shadow-sm"
            : "bg-white text-stitch-muted border-stitch-border hover:border-stitch-ink hover:text-stitch-ink"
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
              ? "bg-stitch-cream text-stitch-gold-dark border-stitch-gold-light"
              : "bg-white text-stitch-muted border-stitch-border hover:border-stitch-gold hover:text-stitch-gold-dark hover:bg-stitch-cream"
          }`}
        >
          {cat.name}
        </button>
      ))}
    </div>
  );
}
