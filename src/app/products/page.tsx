import type { Metadata } from "next";
import { getActiveCategories, getProductListing } from "@/server/catalog.queries";
import { ProductCatalog } from "@/components/catalog/ProductCatalog";
import { SiteShell } from "@/components/layout/SiteShell";
import { AnimatedContainer } from "@/components/ui/AnimatedContainer";

export const dynamic = "force-dynamic";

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

      {/* Interactive Product Catalog wrapper */}
      <ProductCatalog
        categories={categories}
        products={products}
        pagination={pagination}
      />
    </SiteShell>
  );
}
