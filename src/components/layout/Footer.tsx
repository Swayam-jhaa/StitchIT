"use client";

import Link from "next/link";
import { Scissors } from "lucide-react";
import { animate } from "animejs";

const InstagramIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
  </svg>
);

const GlobeIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
    <circle cx="12" cy="12" r="10"/>
    <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/>
    <path d="M2 12h20"/>
  </svg>
);

export function Footer() {
  const handleMouseEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    animate(e.currentTarget, {
      scale: 1.15,
      rotate: '1turn',
      backgroundColor: 'rgba(201, 169, 110, 0.2)',
      borderColor: 'rgba(201, 169, 110, 0.4)',
      duration: 800,
      easing: 'easeOutElastic(1, .5)'
    });
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    animate(e.currentTarget, {
      scale: 1,
      rotate: '0turn',
      backgroundColor: 'rgba(255, 255, 255, 0.06)',
      borderColor: 'rgba(255, 255, 255, 0.03)',
      duration: 600,
      easing: 'easeOutExpo'
    });
  };

  return (
    <footer className="bg-stitch-ink-dark text-white px-6 md:px-16 py-16 overflow-hidden border-t border-stitch-border/10">
      <div className="max-w-[1400px] mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-12 relative z-10">
        {/* Brand */}
        <div>
          <div className="font-heading text-3xl font-semibold text-white mb-4 flex items-center gap-2">
            <Scissors className="w-8 h-8 text-stitch-gold" />
            <span>Stitch<span className="text-stitch-gold">IT</span></span>
          </div>
          <p className="text-sm text-white/40 leading-relaxed max-w-[280px]">
            India&apos;s premium fashion-tech platform connecting customers with
            expert tailors. Quality stitching, delivered to your door.
          </p>
          <div className="mt-6 flex gap-3">
            {[
              { icon: <InstagramIcon />, label: "Instagram" },
              { icon: <GlobeIcon />, label: "Website" },
            ].map((social, i) => (
              <div
                key={i}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
                className="w-10 h-10 bg-white/[0.06] border border-white/[0.03] rounded-full flex items-center justify-center cursor-pointer text-white/70 hover:text-white"
                title={social.label}
              >
                {social.icon}
              </div>
            ))}
          </div>
        </div>



        {/* Platform */}
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[2px] text-white/30 mb-5">
            Platform
          </div>
          <div className="flex flex-col gap-3">
            <Link
              href="/"
              className="text-sm text-white/60 hover:text-stitch-gold transition-colors inline-block w-fit"
            >
              Home
            </Link>
            <Link
              href="/products"
              className="text-sm text-white/60 hover:text-stitch-gold transition-colors inline-block w-fit"
            >
              Collection
            </Link>
            <Link
              href="/measurements"
              className="text-sm text-white/60 hover:text-stitch-gold transition-colors inline-block w-fit"
            >
              Measurements
            </Link>
            <Link
              href="/orders"
              className="text-sm text-white/60 hover:text-stitch-gold transition-colors inline-block w-fit"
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
          <div className="flex flex-col gap-3">
            <span className="text-sm text-white/60 hover:text-white transition-colors cursor-pointer w-fit">FAQ</span>
            <span className="text-sm text-white/60 hover:text-white transition-colors cursor-pointer w-fit">Help Centre</span>
            <span className="text-sm text-white/60 hover:text-white transition-colors cursor-pointer w-fit">Shipping Policy</span>
          </div>
        </div>

        {/* Legal */}
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[2px] text-white/30 mb-5">
            Legal
          </div>
          <div className="flex flex-col gap-3">
            <span className="text-sm text-white/60 hover:text-white transition-colors cursor-pointer w-fit">Privacy Policy</span>
            <span className="text-sm text-white/60 hover:text-white transition-colors cursor-pointer w-fit">Terms of Use</span>
            <span className="text-sm text-white/60 hover:text-white transition-colors cursor-pointer w-fit">Refund Policy</span>
          </div>
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto mt-16 pt-8 border-t border-white/[0.06] flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-white/25">
        <div>© {new Date().getFullYear()} StitchIT. All rights reserved.</div>
        <div className="flex gap-4">
          <span className="hover:text-white/40 cursor-pointer transition-colors">Made with ♥ in India</span>
        </div>
      </div>
    </footer>
  );
}
