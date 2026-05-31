"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { animate } from "animejs";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { Toaster } from "@/components/ui/sonner";

interface SiteShellProps {
  children: ReactNode;
}

export function SiteShell({ children }: SiteShellProps) {
  const pathname = usePathname();
  const mainRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (mainRef.current) {
      // Smooth scale + fade transition when navigating
      animate(mainRef.current, {
        opacity: [0.4, 1],
        translateY: [15, 0],
        duration: 500,
        easing: "easeOutCubic",
      });
    }
  }, [pathname]);

  return (
    <div className="min-h-screen bg-stitch-surface flex flex-col transition-colors duration-300">
      <Navbar />
      <main ref={mainRef} className="pt-[68px] flex-1 flex flex-col">
        {children}
      </main>
      <Footer />
      <Toaster position="bottom-right" richColors />
    </div>
  );
}

