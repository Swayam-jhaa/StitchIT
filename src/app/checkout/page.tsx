import type { Metadata } from "next";
import { CheckoutClient } from "./CheckoutClient";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Checkout — StitchIT",
  description: "Complete your order and choose your payment method.",
};

export default function CheckoutPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-stitch-surface flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-stitch-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-stitch-muted font-medium">Loading checkout...</p>
        </div>
      </div>
    }>
      <CheckoutClient />
    </Suspense>
  );
}
