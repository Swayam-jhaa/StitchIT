"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/providers/CartProvider";
import { SafeImage } from "@/components/ui/SafeImage";
import { Scissors } from "lucide-react";


export function CartDrawer() {
  const router = useRouter();
  const { isDrawerOpen, setIsDrawerOpen, cart, updateQuantity, removeFromCart, cartTotal } = useCart();
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsDrawerOpen(false);
    };
    if (isDrawerOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleEscape);
    } else {
      document.body.style.overflow = "auto";
    }
    return () => {
      document.body.style.overflow = "auto";
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isDrawerOpen, setIsDrawerOpen]);

  const handleCheckout = () => {
    setIsDrawerOpen(false);
    router.push("/checkout");
  };

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={() => setIsDrawerOpen(false)}
        className={`fixed inset-0 bg-black/40 backdrop-blur-xs z-[100] transition-opacity duration-300 ${
          isDrawerOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      />

      {/* Drawer */}
      <div
        ref={drawerRef}
        className={`fixed top-0 right-0 h-full w-full sm:w-[400px] bg-stitch-surface/98 border-l border-stitch-border shadow-2xl flex flex-col z-[101] transition-transform duration-350 cubic-bezier(0.16, 1, 0.3, 1) ${
          isDrawerOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between p-6 border-b border-stitch-border bg-white/50 dark:bg-stitch-cream/50 backdrop-blur-md transition-colors duration-300">

          <h2 className="font-heading text-2xl font-semibold text-stitch-ink flex items-center gap-2">
            Your Cart
            <span className="text-sm bg-stitch-gold/10 text-stitch-gold px-2 py-0.5 rounded-full font-medium">
              {cart.reduce((a, b) => a + b.quantity, 0)} items
            </span>
          </h2>
          <button
            onClick={() => setIsDrawerOpen(false)}
            className="text-stitch-muted hover:text-stitch-ink p-2 rounded-full hover:bg-black/5 transition-colors"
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

        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center opacity-70">
              <span className="text-5xl mb-4">🛍️</span>
              <p className="text-lg font-medium text-stitch-ink mb-2">Your cart is empty</p>
              <p className="text-sm text-stitch-muted">Discover our ready-made collection.</p>
              <button
                onClick={() => {
                  setIsDrawerOpen(false);
                  router.push("/products");
                }}
                className="mt-6 rounded-full border border-stitch-border px-6 py-2.5 text-sm font-medium hover:border-stitch-ink-dark transition-colors"
              >
                Shop Now
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div key={`${item.productId}-${item.variantId}`} className="flex gap-4 p-4 border border-stitch-border rounded-xl bg-white dark:bg-stitch-cream/50 shadow-xs transition-colors duration-300">
                <div className="w-20 h-24 shrink-0 bg-stitch-cream dark:bg-stitch-cream/10 border border-stitch-border/30 rounded-lg overflow-hidden relative">
                  {item.image ? (
                    <SafeImage src={item.image} alt={item.name} fill className="object-cover" />
                  ) : (
                    <div className="w-full h-full bg-stitch-gold/5 flex items-center justify-center text-stitch-gold">
                      <Scissors className="w-6 h-6 animate-pulse" />
                    </div>
                  )}
                </div>

                <div className="flex flex-col flex-1">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-medium text-stitch-ink text-sm leading-tight mb-1">{item.name}</h4>
                      {item.variantName && (
                        <p className="text-xs text-stitch-muted mb-0.5">
                          {item.variantName} {item.colorName ? `· ${item.colorName}` : ""}
                        </p>
                      )}
                      {item.templateId && !item.measurementProfileId && (
                        <div className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-semibold px-2 py-0.5 rounded-md mt-1">
                          <span>📐 Requires Measurements</span>
                        </div>
                      )}
                      {item.templateId && item.measurementProfileId && (
                        <div className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold px-2 py-0.5 rounded-md mt-1">
                          <span>📐 Fitted</span>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => removeFromCart(item.productId)}
                      className="text-stitch-muted hover:text-red-500 transition-colors p-1"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                  <div className="mt-auto flex items-center justify-between">
                    <div className="flex items-center gap-3 border border-stitch-border rounded-full px-2 py-1">
                      <button
                        onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                        className="w-5 h-5 flex items-center justify-center rounded-full hover:bg-black/5 text-stitch-ink transition-colors"
                      >
                        -
                      </button>
                      <span className="text-xs font-medium w-4 text-center">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                        className="w-5 h-5 flex items-center justify-center rounded-full hover:bg-black/5 text-stitch-ink transition-colors"
                      >
                        +
                      </button>
                    </div>
                    <span className="font-semibold text-sm">₹{(item.unitPrice * item.quantity).toLocaleString("en-IN")}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-6 border-t border-stitch-border bg-white dark:bg-stitch-cream/95 backdrop-blur-md transition-colors duration-300">
            <div className="flex justify-between items-center mb-6">
              <span className="text-stitch-muted font-medium">Subtotal</span>
              <span className="font-heading text-2xl font-semibold text-stitch-ink">

                ₹{cartTotal.toLocaleString("en-IN")}
              </span>
            </div>
            <button
              onClick={handleCheckout}
              className="w-full rounded-full bg-stitch-ink-dark text-white py-4 text-sm font-medium tracking-wide hover:bg-stitch-gold-dark hover:shadow-lg transition-all duration-300 transform hover:-translate-y-0.5"
            >
              Proceed to Checkout
            </button>
            <p className="text-center text-[10px] text-stitch-muted mt-3 uppercase tracking-wider font-semibold">
              Taxes and shipping calculated at checkout
            </p>
          </div>
        )}
      </div>
    </>
  );
}
