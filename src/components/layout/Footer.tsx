import Link from "next/link";

export function Footer() {
  return (
    <footer className="bg-stitch-ink text-white px-6 md:px-16 py-16">
      <div className="max-w-[1400px] mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-12">
        {/* Brand */}
        <div>
          <div className="font-heading text-3xl font-semibold text-white mb-4">
            Stitch<span className="text-stitch-gold">IT</span>
          </div>
          <p className="text-sm text-white/40 leading-relaxed max-w-[280px]">
            India&apos;s premium fashion-tech platform connecting customers with
            expert tailors. Quality stitching, delivered to your door.
          </p>
          <div className="mt-6 flex gap-3">
            {["📸", "🐦", "💼"].map((icon, i) => (
              <div
                key={i}
                className="w-9 h-9 bg-white/[0.06] rounded-lg flex items-center justify-center cursor-pointer text-base hover:bg-white/10 transition-colors"
              >
                {icon}
              </div>
            ))}
          </div>
        </div>

        {/* Platform */}
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[2px] text-white/30 mb-5">
            Platform
          </div>
          <div className="flex flex-col gap-2.5">
            <Link
              href="/"
              className="text-sm text-white/60 hover:text-stitch-gold transition-colors"
            >
              Home
            </Link>
            <Link
              href="/products"
              className="text-sm text-white/60 hover:text-stitch-gold transition-colors"
            >
              Collection
            </Link>
            <Link
              href="/measurements"
              className="text-sm text-white/60 hover:text-stitch-gold transition-colors"
            >
              Measurements
            </Link>
            <Link
              href="/orders"
              className="text-sm text-white/60 hover:text-stitch-gold transition-colors"
            >
              My Orders
            </Link>
          </div>
        </div>

        {/* Support */}
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[2px] text-white/30 mb-5">
            Support
          </div>
          <div className="flex flex-col gap-2.5">
            <span className="text-sm text-white/60">FAQ</span>
            <span className="text-sm text-white/60">Help Centre</span>
            <span className="text-sm text-white/60">Shipping Policy</span>
          </div>
        </div>

        {/* Legal */}
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[2px] text-white/30 mb-5">
            Legal
          </div>
          <div className="flex flex-col gap-2.5">
            <span className="text-sm text-white/60">Privacy Policy</span>
            <span className="text-sm text-white/60">Terms of Use</span>
            <span className="text-sm text-white/60">Refund Policy</span>
          </div>
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto mt-12 pt-8 border-t border-white/[0.06] text-center text-xs text-white/25">
        © {new Date().getFullYear()} StitchIT. All rights reserved.
      </div>
    </footer>
  );
}
