import type { Metadata } from "next";
import { SignIn } from "@clerk/nextjs";

export const metadata: Metadata = {
  title: "Sign In — StitchIT",
  description:
    "Sign in to your StitchIT account to manage your measurements, orders, and more.",
};

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-stitch-surface flex">
      {/* Left — branding panel */}
      <div className="hidden lg:flex lg:w-[45%] bg-stitch-ink-dark p-12 flex-col justify-between relative overflow-hidden">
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
        <SignIn
          path="/login"
          appearance={{
            elements: {
              rootBox: "w-full max-w-[420px] flex justify-center",
              cardBox: "w-full border-none shadow-none bg-transparent",
              card: "w-full border border-stitch-border/60 bg-white/80 backdrop-blur-md rounded-2xl shadow-xl p-8 flex flex-col gap-6",
              headerTitle: "font-heading text-3xl font-light tracking-tight text-stitch-ink",
              headerSubtitle: "text-sm text-stitch-muted",
              socialButtonsBlockButton: "rounded-full border border-stitch-border bg-white text-stitch-ink hover:bg-stitch-cream transition-all py-3.5",
              socialButtonsBlockButtonText: "font-medium text-sm text-stitch-ink",
              formButtonPrimary: "rounded-full bg-stitch-ink-dark text-white hover:bg-stitch-gold-dark hover:-translate-y-0.5 hover:shadow-lg transition-all py-3.5 text-sm font-medium",
              formFieldInput: "rounded-xl border border-stitch-border bg-white text-stitch-ink placeholder:text-stitch-muted/60 focus:outline-none focus:ring-2 focus:ring-stitch-gold/40 focus:border-stitch-gold transition-all px-4 py-3.5",
              formFieldLabel: "text-sm font-medium text-stitch-ink mb-2",
              footerActionLink: "text-stitch-gold-dark hover:text-stitch-ink font-medium transition-colors",
              footerActionText: "text-xs text-stitch-muted",
              dividerLine: "bg-stitch-border",
              dividerText: "text-xs text-stitch-muted uppercase tracking-wider bg-white px-3",
            }
          }}
        />
      </div>
    </div>
  );
}
