"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";

export function Navbar() {
  const pathname = usePathname();
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = [
    { href: "/", label: "Home" },
    { href: "/products", label: "Collection" },
    ...(isAuthenticated
      ? [
          { href: "/measurements", label: "Measurements" },
          { href: "/orders", label: "My Orders" },
        ]
      : []),
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-stitch-surface/92 backdrop-blur-xl border-b border-stitch-border h-[68px] flex items-center justify-between px-6 md:px-8">
      {/* Logo */}
      <Link
        href="/"
        className="font-heading text-[28px] font-semibold text-stitch-ink tracking-tight"
      >
        Stitch<span className="text-stitch-gold">IT</span>
      </Link>

      {/* Desktop links */}
      <div className="hidden md:flex items-center gap-8">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={`text-sm font-medium transition-colors ${
              pathname === link.href
                ? "text-stitch-ink"
                : "text-stitch-muted hover:text-stitch-ink"
            }`}
          >
            {link.label}
          </Link>
        ))}
      </div>

      {/* Desktop auth actions */}
      <div className="hidden md:flex items-center gap-3">
        {isLoading ? (
          <div className="h-10 w-24 rounded-full bg-stitch-cream animate-pulse" />
        ) : isAuthenticated ? (
          <>
            <div className="flex items-center gap-2.5 mr-2">
              <div className="w-9 h-9 rounded-full bg-stitch-gold-light flex items-center justify-center text-xs font-bold text-stitch-gold-dark">
                {user?.fullName
                  ?.split(" ")
                  .map((n) => n[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase() ?? "U"}
              </div>
              <span className="text-sm font-medium text-stitch-ink max-w-[120px] truncate">
                {user?.fullName}
              </span>
            </div>
            <button
              onClick={() => logout()}
              className="text-sm font-medium text-stitch-muted hover:text-stitch-ink transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </>
        ) : (
          <>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full border border-stitch-border bg-transparent px-5 py-2.5 text-sm font-medium text-stitch-ink transition-all hover:border-stitch-ink hover:-translate-y-0.5"
            >
              Sign In
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full bg-stitch-ink text-white px-5 py-2.5 text-sm font-medium transition-all hover:bg-stitch-gold-dark hover:-translate-y-0.5"
            >
              Get Started
            </Link>
          </>
        )}
      </div>

      {/* Mobile hamburger */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="md:hidden flex flex-col gap-1.5 p-2 cursor-pointer"
        aria-label="Toggle menu"
      >
        <span
          className={`block w-5 h-0.5 bg-stitch-ink transition-transform ${mobileOpen ? "rotate-45 translate-y-2" : ""}`}
        />
        <span
          className={`block w-5 h-0.5 bg-stitch-ink transition-opacity ${mobileOpen ? "opacity-0" : ""}`}
        />
        <span
          className={`block w-5 h-0.5 bg-stitch-ink transition-transform ${mobileOpen ? "-rotate-45 -translate-y-2" : ""}`}
        />
      </button>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="absolute top-[68px] left-0 right-0 bg-stitch-surface border-b border-stitch-border py-4 px-6 flex flex-col gap-3 md:hidden animate-in fade-in slide-in-from-top-2 duration-200">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className={`text-sm font-medium py-2 ${
                pathname === link.href
                  ? "text-stitch-ink"
                  : "text-stitch-muted"
              }`}
            >
              {link.label}
            </Link>
          ))}
          <div className="border-t border-stitch-border pt-3 mt-1">
            {isAuthenticated ? (
              <button
                onClick={() => {
                  logout();
                  setMobileOpen(false);
                }}
                className="text-sm font-medium text-stitch-muted cursor-pointer"
              >
                Sign Out
              </button>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center gap-2 rounded-full bg-stitch-ink text-white px-5 py-2.5 text-sm font-medium"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
