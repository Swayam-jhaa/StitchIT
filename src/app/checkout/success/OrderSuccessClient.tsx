"use client";

import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { SiteShell } from "@/components/layout/SiteShell";

export function OrderSuccessClient() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId");
  const orderNumber = searchParams.get("orderNumber") || "STITCH-XXXXXX";

  return (
    <SiteShell>
      <div className="px-8 md:px-16 py-20 max-w-[640px] mx-auto text-center">
        {/* Success animation */}
        <div className="w-24 h-24 bg-stitch-sage/10 rounded-full flex items-center justify-center mx-auto mb-8">
          <div className="w-16 h-16 bg-stitch-sage/20 rounded-full flex items-center justify-center text-4xl animate-bounce">
            ✓
          </div>
        </div>

        <div className="text-[11px] font-semibold text-stitch-sage uppercase tracking-[2px] mb-4">
          Order Placed Successfully
        </div>

        <h1 className="font-heading text-4xl md:text-5xl font-light tracking-tight mb-4">
          Thank You!
        </h1>

        <p className="text-base text-stitch-muted max-w-[400px] mx-auto mb-6 leading-relaxed">
          Your order has been placed and our expert tailors will begin working on
          your garment soon.
        </p>

        {/* Order info card */}
        <div className="bg-white border border-stitch-border rounded-[20px] p-6 md:p-8 mb-8 text-left">
          <div className="flex justify-between items-center mb-5">
            <span className="text-sm text-stitch-muted">Order Number</span>
            <span className="font-mono text-sm font-bold text-stitch-ink bg-stitch-cream px-3 py-1.5 rounded-lg">
              {orderNumber}
            </span>
          </div>

          <div className="space-y-3 text-sm border-t border-stitch-border pt-5">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-stitch-cream rounded-lg flex items-center justify-center text-sm">
                📋
              </div>
              <div>
                <span className="font-medium">Order Received</span>
                <span className="text-stitch-muted ml-2">
                  We&apos;ve received your order
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-stitch-cream rounded-lg flex items-center justify-center text-sm">
                ✂️
              </div>
              <div>
                <span className="font-medium">Tailoring Begins</span>
                <span className="text-stitch-muted ml-2">
                  Expert tailors start crafting
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-stitch-cream rounded-lg flex items-center justify-center text-sm">
                📦
              </div>
              <div>
                <span className="font-medium">Delivery</span>
                <span className="text-stitch-muted ml-2">
                  Estimated 3–5 business days
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap gap-3 justify-center">
          {orderId && (
            <Link
              href={`/orders/${orderId}`}
              className="inline-flex items-center gap-2 rounded-full bg-stitch-ink-dark text-white px-7 py-3.5 text-sm font-medium transition-all hover:bg-stitch-gold-dark hover:-translate-y-0.5 hover:shadow-lg"
            >
              View Order Details
            </Link>
          )}
          <Link
            href="/orders"
            className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-stitch-border bg-transparent text-stitch-ink px-7 py-3.5 text-sm font-medium transition-all hover:border-stitch-ink-dark hover:-translate-y-0.5"
          >
            My Orders
          </Link>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-stitch-border bg-transparent text-stitch-ink px-7 py-3.5 text-sm font-medium transition-all hover:border-stitch-ink-dark hover:-translate-y-0.5"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </SiteShell>
  );
}
