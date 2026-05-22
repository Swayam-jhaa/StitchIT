import type { Metadata } from "next";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Sign In — StitchIT",
  description:
    "Sign in to your StitchIT account to manage your measurements, orders, and more.",
};

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-stitch-surface flex">
      {/* Left — branding panel */}
      <div className="hidden lg:flex lg:w-[45%] bg-stitch-ink p-12 flex-col justify-between relative overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-[400px] h-[400px] rounded-full bg-stitch-gold/5 -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-[300px] h-[300px] rounded-full bg-stitch-gold/5 translate-y-1/2 -translate-x-1/2" />

        <div className="relative z-10">
          <div className="font-heading text-4xl font-semibold text-white mb-2">
            Stitch<span className="text-stitch-gold">IT</span>
          </div>
          <p className="text-white/40 text-sm">
            Premium fashion-tech platform
          </p>
        </div>

        <div className="relative z-10 space-y-6">
          <div className="font-heading text-4xl md:text-5xl text-white font-light leading-tight">
            Fashion Crafted
            <br />
            <em className="text-stitch-gold italic">Just for You</em>
          </div>
          <p className="text-white/50 leading-relaxed text-sm max-w-[360px]">
            Upload your design, share your measurements, and receive perfectly
            stitched garments — delivered to your doorstep with care.
          </p>
        </div>

        <div className="relative z-10 flex gap-12">
          {[
            { num: "12K+", label: "Happy Customers" },
            { num: "850+", label: "Expert Tailors" },
            { num: "4.9★", label: "Avg Rating" },
          ].map((stat, i) => (
            <div key={i}>
              <div className="font-heading text-2xl font-semibold text-stitch-gold">
                {stat.num}
              </div>
              <div className="text-xs text-white/40 mt-0.5">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Right — form panel */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <LoginForm />
      </div>
    </div>
  );
}
