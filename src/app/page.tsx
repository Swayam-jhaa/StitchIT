import type { Metadata } from "next";
import { getProductListing } from "@/server/catalog.queries";
import { SiteShell } from "@/components/layout/SiteShell";
import { HomeClient } from "./HomeClient";

export const metadata: Metadata = {
  title: "StitchIT — Premium Fashion-Tech Platform",
  description:
    "India's premium tailoring platform. Upload your design, share your measurements, and receive perfectly stitched garments delivered to your doorstep.",
};

export default async function HomePage() {
  let featuredProducts: any[] = [];
  try {
    const res = await getProductListing({
      featured: true,
      limit: 4,
      page: 1,
    });
    featuredProducts = res.items;
  } catch (error) {
    console.warn("Failed to fetch featured products from database during build time:", error);
  }

  return (
    <SiteShell>
      <HomeClient featuredProducts={featuredProducts} />
    </SiteShell>
  );
}

