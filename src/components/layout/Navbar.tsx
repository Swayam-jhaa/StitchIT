"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useCart } from "@/components/providers/CartProvider";
import gsap from "gsap";
import { toast } from "sonner";

function getInitials(name: string) {
  const parts = name.split(" ");
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function Navbar() {
  const pathname = usePathname();
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { cartCount, setIsDrawerOpen } = useCart();
  const progressBarRef = useRef<HTMLDivElement>(null);

  const [addresses, setAddresses] = useState<any[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [addressesOpen, setAddressesOpen] = useState(false);

  const fetchAddresses = async () => {
    if (!isAuthenticated) return;
    setLoadingAddresses(true);
    try {
      const res = await fetch("/api/v1/me/addresses", {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setAddresses(data.data || []);
        }
      }
    } catch {
      console.error("Failed to load addresses");
    } finally {
      setLoadingAddresses(false);
    }
  };

  const handleDeleteAddress = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this address?")) return;
    try {
      const res = await fetch(`/api/v1/me/addresses/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) {
        toast.success("Address deleted successfully");
        fetchAddresses();
      } else {
        toast.error("Failed to delete address");
      }
    } catch {
      toast.error("Network error deleting address");
    }
  };

  const [showReferralModal, setShowReferralModal] = useState(false);
  const [referralCode, setReferralCode] = useState("");
  const [applyingReferral, setApplyingReferral] = useState(false);

  useEffect(() => {
    const checkReferral = async () => {
      if (!isAuthenticated) return;
      
      // Check if dismissed in this session
      const dismissed = localStorage.getItem("stitchit_referral_dismissed");
      if (dismissed === "true") return;

      try {
        const res = await fetch("/api/v1/referral/apply", { credentials: "include" });
        if (res.ok) {
          const result = await res.json();
          if (result.success && !result.data.hasApplied) {
            setShowReferralModal(true);
          }
        }
      } catch (err) {
        console.error("Error checking referral status:", err);
      }
    };

    checkReferral();
  }, [isAuthenticated]);

  useEffect(() => {
    if (sidebarOpen && isAuthenticated) {
      fetchAddresses();
    }
  }, [sidebarOpen, isAuthenticated]);

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = scrollHeight > 0 ? scrollY / scrollHeight : 0;
      
      if (progressBarRef.current) {
        gsap.to(progressBarRef.current, {
          scaleX: progress,
          duration: 0.1,
          ease: "none",
          transformOrigin: "left"
        });
      }

      setScrolled(scrollY > 20);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const links = [
    { href: "/", label: "Home" },
    { href: "/products", label: "Collection" },
    { href: "/custom-designs", label: "Custom Designs" },
    { href: "/alterations", label: "Alterations & Repair" },
    ...(isAuthenticated
      ? [
          { href: "/measurements", label: "Measurements" },
          { href: "/orders", label: "My Orders" },
          ...(user?.role === "super_admin"
            ? [{ href: "/admin", label: "Admin Portal" }]
            : []),
        ]
      : []),
  ];

  return (
    <>
      <nav 
        className={`fixed top-0 left-0 right-0 z-50 h-[68px] flex items-center justify-between px-6 md:px-8 transition-all duration-300 ${
          scrolled 
            ? "bg-stitch-surface/80 backdrop-blur-xl border-b border-stitch-border/50 shadow-sm" 
            : "bg-transparent border-b border-transparent"
        }`}
      >
        {/* Progress Bar */}
        <div 
          ref={progressBarRef} 
          className="absolute bottom-0 left-0 h-[2px] bg-stitch-gold w-full origin-left scale-x-0"
        />

        {/* Logo */}
        <Link
          href="/"
          className="font-heading text-[28px] font-semibold text-stitch-ink tracking-tight relative z-10"
        >
          Stitch<span className="text-stitch-gold">IT</span>
        </Link>

        {/* Desktop links */}
        <div className="hidden md:flex items-center gap-8 relative z-10">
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
        <div className="hidden md:flex items-center gap-3 relative z-10">
          {isLoading ? (
            <div className="h-10 w-24 rounded-full bg-stitch-cream animate-pulse" />
          ) : isAuthenticated ? (
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-stitch-ink max-w-[120px] truncate">
                {user?.fullName}
              </span>
              <button
                onClick={() => setSidebarOpen(true)}
                className="relative w-9 h-9 rounded-full border border-stitch-gold/20 overflow-hidden cursor-pointer hover:border-stitch-gold/60 transition-colors"
              >
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-stitch-gold/10 flex items-center justify-center text-stitch-gold text-sm font-medium">
                    {user?.fullName ? getInitials(user.fullName) : "U"}
                  </div>
                )}
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className={`inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-medium transition-all hover:-translate-y-0.5 ${
                scrolled ? "border-stitch-border bg-stitch-surface text-stitch-ink hover:border-stitch-ink" : "border-stitch-ink/20 bg-stitch-ink/5 text-stitch-ink hover:border-stitch-ink hover:bg-stitch-ink/10"
              }`}
            >
              Sign In
            </Link>
          )}

          {/* Cart Icon */}
          <button
            onClick={() => setIsDrawerOpen(true)}
            className="relative p-2 text-stitch-ink hover:text-stitch-gold transition-colors cursor-pointer"
            aria-label="Open cart"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
            {cartCount > 0 && (
              <span className="absolute top-0 right-0 w-4 h-4 bg-stitch-gold text-white text-[10px] font-bold flex items-center justify-center rounded-full">
                {cartCount}
              </span>
            )}
          </button>
        </div>

        {/* Mobile Actions & Hamburger */}
        <div className="flex md:hidden items-center gap-4 relative z-10">
          {isLoading ? (
            <div className="h-8 w-8 rounded-full bg-stitch-cream animate-pulse" />
          ) : isAuthenticated ? (
            <button
              onClick={() => setSidebarOpen(true)}
              className="relative w-8 h-8 rounded-full border border-stitch-gold/20 overflow-hidden cursor-pointer hover:border-stitch-gold/60 transition-colors"
            >
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-stitch-gold/10 flex items-center justify-center text-stitch-gold text-xs font-medium">
                  {user?.fullName ? getInitials(user.fullName) : "U"}
                </div>
              )}
            </button>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-full border border-stitch-border px-3 py-1.5 text-xs font-medium text-stitch-ink transition-all bg-stitch-surface/50"
            >
              Sign In
            </Link>
          )}

          {/* Mobile Cart Icon */}
          <button
            onClick={() => setIsDrawerOpen(true)}
            className="relative p-1.5 text-stitch-ink hover:text-stitch-gold transition-colors cursor-pointer"
            aria-label="Open cart"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-stitch-gold text-white text-[10px] font-bold flex items-center justify-center rounded-full">
                {cartCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="flex flex-col gap-1.5 p-2 cursor-pointer"
            aria-label="Toggle menu"
          >
            <span
              className={`block w-5 h-0.5 transition-transform ${scrolled || mobileOpen ? "bg-stitch-ink" : "bg-stitch-ink"} ${mobileOpen ? "rotate-45 translate-y-2" : ""}`}
            />
            <span
              className={`block w-5 h-0.5 transition-opacity ${scrolled || mobileOpen ? "bg-stitch-ink" : "bg-stitch-ink"} ${mobileOpen ? "opacity-0" : ""}`}
            />
            <span
              className={`block w-5 h-0.5 transition-transform ${scrolled || mobileOpen ? "bg-stitch-ink" : "bg-stitch-ink"} ${mobileOpen ? "-rotate-45 -translate-y-2" : ""}`}
            />
          </button>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="absolute top-[68px] left-0 right-0 bg-stitch-surface border-b border-stitch-border py-4 px-6 flex flex-col gap-3 md:hidden animate-in fade-in slide-in-from-top-2 duration-200 shadow-xl">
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
          </div>
        )}
      </nav>

      {/* Sidebar Drawer */}
      <div
        className={`fixed inset-0 z-[100] transition-all duration-300 ${
          sidebarOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      >
        {/* Backdrop */}
        <div
          onClick={() => setSidebarOpen(false)}
          className="absolute inset-0 bg-black/40 backdrop-blur-xs"
        />

        {/* Drawer Panel */}
        <div
          className={`absolute top-0 right-0 h-full w-full sm:w-[380px] bg-stitch-surface/98 border-l border-stitch-border shadow-2xl flex flex-col transition-transform duration-350 cubic-bezier(0.16, 1, 0.3, 1) ${
            sidebarOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-stitch-border">
            <h3 className="font-heading text-lg font-semibold text-stitch-ink">Account</h3>
            <button
              onClick={() => setSidebarOpen(false)}
              className="text-stitch-muted hover:text-stitch-ink p-2 cursor-pointer transition-colors"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* User Profile Info */}
          <div className="p-6 border-b border-stitch-border flex items-center gap-4 bg-stitch-cream/10">
            <div className="w-14 h-14 rounded-full border border-stitch-gold/20 overflow-hidden bg-stitch-gold/5 flex items-center justify-center shrink-0">
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-stitch-gold text-lg font-medium">
                  {user?.fullName ? getInitials(user.fullName) : "U"}
                </span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-semibold text-stitch-ink text-sm truncate">{user?.fullName}</h4>
              <p className="text-xs text-stitch-muted truncate mt-0.5">{user?.email}</p>
              <span className="inline-block mt-2 px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase bg-stitch-gold/10 text-stitch-gold rounded">
                {user?.role === "super_admin" ? "Admin" : "Customer"}
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="flex-1 overflow-y-auto py-4">
            <div className="px-6 py-2 text-[10px] font-bold text-stitch-muted tracking-wider uppercase">
              Menu
            </div>
            <div className="flex flex-col mt-2">
              <Link
                href="/measurements"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-3 px-6 py-3.5 text-sm font-medium text-stitch-muted hover:text-stitch-ink hover:bg-stitch-cream/20 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-stitch-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                </svg>
                My Saved Measurements
              </Link>
              <Link
                href="/orders"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-3 px-6 py-3.5 text-sm font-medium text-stitch-muted hover:text-stitch-ink hover:bg-stitch-cream/20 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-stitch-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
                My Orders
              </Link>

              {/* My Saved Addresses Collapsible Section */}
              <div>
                <button
                  onClick={() => setAddressesOpen(!addressesOpen)}
                  className="w-full flex items-center justify-between px-6 py-3.5 text-sm font-medium text-stitch-muted hover:text-stitch-ink hover:bg-stitch-cream/20 transition-colors cursor-pointer focus:outline-none"
                >
                  <div className="flex items-center gap-3">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-stitch-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span>My Saved Addresses</span>
                  </div>
                  <span className={`text-xs transition-transform duration-200 ${addressesOpen ? "rotate-180" : ""}`}>
                    ▼
                  </span>
                </button>

                {addressesOpen && (
                  <div className="px-6 py-2 bg-stitch-cream/10 border-y border-stitch-border/50 max-h-[250px] overflow-y-auto space-y-3 animate-in fade-in slide-in-from-top-1 duration-200">
                    {loadingAddresses ? (
                      <div className="text-xs text-stitch-muted py-2 animate-pulse">Loading addresses...</div>
                    ) : addresses.length === 0 ? (
                      <div className="text-xs text-stitch-muted py-2">No saved addresses.</div>
                    ) : (
                      addresses.map((addr) => (
                        <div key={addr.id} className="flex justify-between items-start gap-2 p-2.5 rounded-lg border border-stitch-border bg-white shadow-2xs group/item">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <span className="text-xs font-semibold text-stitch-ink">{addr.label}</span>
                              {addr.isDefault && (
                                <span className="bg-stitch-cream border border-stitch-gold-light text-[9px] font-semibold text-stitch-gold-dark px-1.5 py-0.2 rounded-full">
                                  Default
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-stitch-muted leading-tight font-medium">
                              {addr.recipientName} · {addr.phone}
                            </p>
                            <p className="text-[11px] text-stitch-muted leading-tight truncate mt-0.5">
                              {addr.line1}
                            </p>
                            <p className="text-[10px] text-stitch-muted/70 leading-tight">
                              {addr.city}, {addr.state} - {addr.pincode}
                            </p>
                          </div>
                          <button
                            onClick={(e) => handleDeleteAddress(addr.id, e)}
                            className="text-stitch-muted hover:text-stitch-rose p-1 rounded hover:bg-stitch-rose/5 cursor-pointer self-center"
                            title="Delete Address"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
              {user?.role === "super_admin" && (
                <Link
                  href="/admin"
                  onClick={() => setSidebarOpen(false)}
                  className="flex items-center gap-3 px-6 py-3.5 text-sm font-medium text-stitch-muted hover:text-stitch-ink hover:bg-stitch-cream/20 transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-stitch-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  Admin Portal
                </Link>
              )}
            </div>
          </div>

          {/* Footer / Sign Out */}
          <div className="p-6 border-t border-stitch-border bg-stitch-surface">
            <button
              onClick={() => {
                setSidebarOpen(false);
                logout();
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-stitch-border hover:border-red-500/30 hover:bg-red-500/5 text-sm font-medium text-stitch-muted hover:text-red-500 py-3 transition-all cursor-pointer"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              Sign Out
            </button>
          </div>
        </div>
      </div>

      {showReferralModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div 
            onClick={() => {
              setShowReferralModal(false);
              localStorage.setItem("stitchit_referral_dismissed", "true");
            }}
            className="absolute inset-0 bg-black/60 backdrop-blur-md"
          />

          <div className="relative bg-white border border-stitch-border max-w-md w-full rounded-2xl p-6 shadow-2xl text-center z-10 animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => {
                setShowReferralModal(false);
                localStorage.setItem("stitchit_referral_dismissed", "true");
              }}
              className="absolute top-4 right-4 text-stitch-muted hover:text-stitch-ink p-1 cursor-pointer transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <div className="w-12 h-12 rounded-full bg-stitch-gold/10 text-stitch-gold flex items-center justify-center mx-auto mb-4 border border-stitch-gold/20">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
              </svg>
            </div>

            <h3 className="font-serif text-xl text-stitch-dark font-medium mb-2">
              Were you referred?
            </h3>
            <p className="text-stitch-dark/70 text-xs leading-relaxed mb-6">
              Enter a referral code from a friend to link your accounts. You'll both receive exclusive perks and discounts!
            </p>

            <form 
              onSubmit={async (e) => {
                e.preventDefault();
                if (!referralCode.trim()) return;
                setApplyingReferral(true);
                try {
                  const res = await fetch("/api/v1/referral/apply", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ code: referralCode }),
                    credentials: "include"
                  });
                  const result = await res.json();
                  if (res.ok && result.success) {
                    toast.success(`Success! Connected to campaign "${result.data.campaignName}"`);
                    setShowReferralModal(false);
                    localStorage.setItem("stitchit_referral_dismissed", "true");
                  } else {
                    toast.error(result.error?.message || "Invalid or expired referral code.");
                  }
                } catch {
                  toast.error("Network error. Please try again.");
                } finally {
                  setApplyingReferral(false);
                }
              }}
              className="space-y-4"
            >
              <input
                type="text"
                placeholder="ENTER REFERRAL CODE"
                value={referralCode}
                onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                className="w-full px-4 py-3 rounded-lg border border-stitch-border text-center font-bold tracking-widest text-stitch-dark focus:border-stitch-gold focus:outline-none bg-stitch-cream/10"
              />

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowReferralModal(false);
                    localStorage.setItem("stitchit_referral_dismissed", "true");
                  }}
                  className="flex-1 py-3 border border-stitch-border text-stitch-dark font-medium rounded-lg text-sm hover:bg-stitch-cream/20 cursor-pointer transition-colors"
                >
                  Skip
                </button>
                <button
                  type="submit"
                  disabled={applyingReferral || !referralCode.trim()}
                  className="flex-1 py-3 bg-stitch-gold text-white font-medium rounded-lg text-sm hover:bg-stitch-gold/90 cursor-pointer transition-colors shadow-sm disabled:bg-stitch-gold/50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
                >
                  {applyingReferral ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    "Apply Code"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

