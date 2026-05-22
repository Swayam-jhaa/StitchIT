import type { Metadata } from "next";
import Link from "next/link";
import { getProductListing } from "@/server/catalog.queries";
import { ProductCard } from "@/components/catalog/ProductCard";
import { SiteShell } from "@/components/layout/SiteShell";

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
      {/* HERO */}
      <div className="px-8 md:px-16 pt-16 md:pt-24 pb-16 md:pb-24 max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-20 items-center">
        <div>
          <div className="inline-flex items-center gap-2 bg-stitch-cream border border-stitch-gold-light rounded-full px-4 py-1.5 text-xs font-medium text-stitch-gold-dark uppercase tracking-wider mb-6">
            ✦ India&apos;s Premium Tailoring Platform
          </div>
          <h1 className="font-heading text-5xl md:text-7xl lg:text-[80px] font-light leading-[1.05] tracking-tight mb-6">
            Fashion Crafted
            <br />
            <em className="italic text-stitch-gold">Just for You</em>
          </h1>
          <p className="text-base md:text-lg text-stitch-muted max-w-[480px] mb-10 leading-relaxed font-light">
            Upload your design, share your measurements, and receive perfectly
            stitched garments — delivered to your doorstep with care.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/products"
              className="inline-flex items-center gap-2 rounded-full bg-stitch-ink text-white px-7 py-3.5 text-sm font-medium transition-all hover:bg-stitch-gold-dark hover:-translate-y-0.5 hover:shadow-lg"
            >
              📤 Explore Collection
            </Link>
            <Link
              href="/measurements"
              className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-stitch-border bg-transparent text-stitch-ink px-7 py-3.5 text-sm font-medium transition-all hover:border-stitch-ink hover:-translate-y-0.5"
            >
              📐 My Measurements
            </Link>
          </div>

          {/* Stats */}
          <div className="mt-10 flex gap-8">
            {[
              { num: "12,000+", label: "Happy Customers" },
              { num: "850+", label: "Expert Tailors" },
              { num: "4.9★", label: "Avg. Rating" },
            ].map((stat, i) => (
              <div key={i} className="flex items-center gap-8">
                <div>
                  <div className="font-heading text-2xl md:text-3xl font-semibold text-stitch-ink">
                    {stat.num}
                  </div>
                  <div className="text-xs text-stitch-muted mt-0.5">
                    {stat.label}
                  </div>
                </div>
                {i < 2 && (
                  <div className="w-px h-10 bg-stitch-border hidden md:block" />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Hero Visual Cards */}
        <div className="relative h-[480px] md:h-[560px] hidden lg:block">
          <div className="absolute top-0 right-0 w-[320px] bg-white border border-stitch-border rounded-[20px] p-6 shadow-[0_20px_60px_rgba(0,0,0,0.06)]">
            <div className="w-full h-[200px] bg-gradient-to-br from-stitch-cream to-stitch-gold-light rounded-xl flex items-center justify-center text-5xl mb-4">
              👗
            </div>
            <div className="flex justify-between items-start mb-2">
              <div>
                <span className="inline-flex items-center gap-1.5 bg-stitch-cream border border-stitch-gold-light rounded-full px-3 py-1 text-[11px] font-medium text-stitch-gold-dark">
                  ✓ Kurti
                </span>
                <div className="font-heading text-lg font-medium mt-1">
                  Anarkali Design
                </div>
              </div>
              <div className="text-sm font-semibold text-stitch-gold-dark">
                ₹1,200
              </div>
            </div>
            <div className="text-xs text-stitch-muted">
              Tailoring in Progress
            </div>
            <div className="h-1 bg-stitch-border rounded-full overflow-hidden mt-2">
              <div className="h-full bg-stitch-gold rounded-full w-[68%]" />
            </div>
            <div className="flex justify-between mt-1.5 text-[11px] text-stitch-muted">
              <span>Measurement ✓</span>
              <span>68% done</span>
            </div>
          </div>

          <div className="absolute bottom-20 left-0 w-[240px] bg-white border border-stitch-border rounded-[20px] p-5 shadow-[0_20px_60px_rgba(0,0,0,0.06)]">
            <div className="text-2xl mb-3">📐</div>
            <div className="text-sm font-medium mb-1.5">
              Smart Measurements
            </div>
            <div className="text-xs text-stitch-muted mb-3">
              Perfectly fitted, every time
            </div>
            <div className="flex gap-1 flex-wrap">
              {["Chest: 36\"", "Length: 48\"", "Sleeve: 24\""].map(
                (chip, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center bg-stitch-cream border border-stitch-border rounded-full px-3 py-1 text-xs font-medium text-stitch-ink2"
                  >
                    {chip}
                  </span>
                )
              )}
            </div>
          </div>

          <div className="absolute top-[200px] right-5 bg-stitch-ink text-white rounded-xl p-4 px-5">
            <div className="text-[11px] text-white/50 mb-1">DELIVERY</div>
            <div className="text-[15px] font-semibold">
              Pay After Delivery 📦
            </div>
            <div className="text-[11px] text-white/50 mt-0.5">
              Zero upfront cost
            </div>
          </div>
        </div>
      </div>

      {/* STATS BAR */}
      <div className="bg-stitch-ink py-8 px-8 md:px-16 flex flex-wrap justify-center gap-12 md:gap-20">
        {[
          { num: "12K+", label: "Orders Completed" },
          { num: "850+", label: "Expert Tailors" },
          { num: "15+", label: "Cities Active" },
          { num: "4.9★", label: "Customer Rating" },
          { num: "48hr", label: "Avg Delivery" },
        ].map((stat, i) => (
          <div key={i} className="text-center">
            <div className="font-heading text-3xl md:text-4xl font-semibold text-stitch-gold leading-none">
              {stat.num}
            </div>
            <div className="text-xs text-white/50 mt-1 uppercase tracking-wider">
              {stat.label}
            </div>
          </div>
        ))}
      </div>

      {/* HOW IT WORKS */}
      <div className="px-8 md:px-16 py-20 md:py-24 max-w-[1400px] mx-auto">
        <div className="text-[11px] font-semibold text-stitch-gold-dark uppercase tracking-[2px] mb-4">
          Simple Process
        </div>
        <h2 className="font-heading text-4xl md:text-5xl font-light tracking-tight mb-4">
          How StitchIT Works
        </h2>
        <p className="text-base text-stitch-muted max-w-[520px] leading-relaxed">
          From design to doorstep in 4 simple steps. No upfront payment, no
          hassle.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-16">
          {[
            {
              num: "01",
              icon: "📤",
              title: "Browse Collection",
              desc: "Explore our curated catalog of premium garments designed for every occasion.",
            },
            {
              num: "02",
              icon: "📐",
              title: "Add Measurements",
              desc: "Enter your precise measurements or select from standard size presets.",
            },
            {
              num: "03",
              icon: "✂️",
              title: "We Tailor It",
              desc: "Our expert tailors craft your garment with precision and care.",
            },
            {
              num: "04",
              icon: "📦",
              title: "Pay on Delivery",
              desc: "Receive your perfectly stitched outfit, inspect it, then pay.",
            },
          ].map((step) => (
            <div
              key={step.num}
              className="bg-white border border-stitch-border rounded-[20px] p-8 relative overflow-hidden group transition-all hover:-translate-y-1 hover:shadow-[0_20px_40px_rgba(0,0,0,0.06)]"
            >
              <div className="font-heading text-6xl font-light text-stitch-border absolute top-4 right-5 leading-none">
                {step.num}
              </div>
              <div className="w-12 h-12 bg-stitch-cream rounded-xl flex items-center justify-center text-2xl mb-5">
                {step.icon}
              </div>
              <div className="font-heading text-xl font-medium mb-2.5">
                {step.title}
              </div>
              <div className="text-sm text-stitch-muted leading-relaxed">
                {step.desc}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* FEATURED PRODUCTS */}
      {featuredProducts.length > 0 && (
        <div className="bg-stitch-cream px-8 md:px-16 py-20">
          <div className="max-w-[1400px] mx-auto">
            <div className="flex justify-between items-end mb-12">
              <div>
                <div className="text-[11px] font-semibold text-stitch-gold-dark uppercase tracking-[2px] mb-4">
                  Featured Collection
                </div>
                <h2 className="font-heading text-4xl md:text-5xl font-light tracking-tight">
                  Trending Designs
                </h2>
              </div>
              <Link
                href="/products"
                className="hidden md:inline-flex items-center gap-2 rounded-full border-[1.5px] border-stitch-border bg-transparent text-stitch-ink px-6 py-3 text-sm font-medium transition-all hover:border-stitch-ink hover:-translate-y-0.5"
              >
                View All →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredProducts.map((product) => (
                <ProductCard key={product.id} {...product} />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TESTIMONIALS */}
      <div className="bg-stitch-cream px-8 md:px-16 py-20">
        <div className="max-w-[1400px] mx-auto">
          <div className="text-[11px] font-semibold text-stitch-gold-dark uppercase tracking-[2px] mb-4">
            Customer Love
          </div>
          <h2 className="font-heading text-4xl md:text-5xl font-light tracking-tight mb-16">
            What Our Customers Say
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                text: "Finally, a tailor who gets my measurements right the first time. The Anarkali I ordered fits like a dream.",
                name: "Priya Raghunath",
                loc: "Mumbai, Maharashtra",
                init: "PR",
              },
              {
                text: "I was skeptical about pay-after-delivery but StitchIT delivered flawlessly. My lehenga was stunning.",
                name: "Anjali Kapoor",
                loc: "Delhi, NCR",
                init: "AK",
              },
              {
                text: "The measurement system is gold. Professional, quick, and my shirt fits better than anything off the rack.",
                name: "Rahul Sharma",
                loc: "Bangalore, Karnataka",
                init: "RS",
              },
            ].map((t, i) => (
              <div
                key={i}
                className="bg-white border border-stitch-border rounded-[20px] p-8"
              >
                <div className="text-stitch-gold text-base tracking-widest mb-4">
                  ★★★★★
                </div>
                <p className="font-heading text-lg text-stitch-ink leading-relaxed mb-6 italic">
                  &ldquo;{t.text}&rdquo;
                </p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-stitch-gold-light flex items-center justify-center text-sm font-bold text-stitch-gold-dark">
                    {t.init}
                  </div>
                  <div>
                    <div className="text-sm font-medium">{t.name}</div>
                    <div className="text-xs text-stitch-muted">{t.loc}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* WHY STITCHIT */}
      <div className="px-8 md:px-16 py-20 max-w-[1400px] mx-auto">
        <div className="text-[11px] font-semibold text-stitch-gold-dark uppercase tracking-[2px] mb-4">
          Why Choose Us
        </div>
        <h2 className="font-heading text-4xl md:text-5xl font-light tracking-tight mb-12">
          The StitchIT Difference
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              icon: "🛡️",
              title: "Pay After Delivery",
              desc: "Zero upfront payment. You pay only after receiving and inspecting your garment.",
            },
            {
              icon: "⚡",
              title: "48-Hour Turnaround",
              desc: "Express tailoring for urgent needs. Standard orders ready in 3–5 business days.",
            },
            {
              icon: "📍",
              title: "Real-Time Tracking",
              desc: "Watch your order progress from pickup to delivery with live status updates.",
            },
          ].map((f, i) => (
            <div
              key={i}
              className="p-7 border border-stitch-border rounded-[20px] bg-white"
            >
              <div className="text-3xl mb-4">{f.icon}</div>
              <div className="font-heading text-xl font-medium mb-2">
                {f.title}
              </div>
              <div className="text-sm text-stitch-muted leading-relaxed">
                {f.desc}
              </div>
            </div>
          ))}
        </div>
      </div>
    </SiteShell>
  );
}
