import type { Metadata } from "next";
import { OrderSuccessClient } from "./OrderSuccessClient";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Order Confirmed — StitchIT",
  description: "Your order has been placed successfully!",
};

export default function SuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-stitch-surface flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-stitch-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-stitch-muted font-medium">Loading order status...</p>
        </div>
      </div>
    }>
      <OrderSuccessClient />
    </Suspense>
  );
}
