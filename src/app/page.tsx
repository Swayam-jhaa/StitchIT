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
  const { items: featuredProducts } = await getProductListing({
    featured: true,
    limit: 4,
    page: 1,
  });

  return (
    <SiteShell>
      <HomeClient featuredProducts={featuredProducts} />
    </SiteShell>
  );
}
