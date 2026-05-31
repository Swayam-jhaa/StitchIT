"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function OrdersError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Orders error:", error);
  }, [error]);

  return (
    <div className="p-8 text-center min-h-[50vh] flex flex-col items-center justify-center">
      <div className="text-4xl mb-4">📦</div>
      <h2 className="text-xl font-semibold mb-2">Orders Error</h2>
      <p className="text-sm text-stitch-muted max-w-md mx-auto mb-6">
        We could not load your order history at this moment. Please try refreshing the page.
      </p>
      <div className="flex gap-4 justify-center">
        <button
          onClick={() => reset()}
          className="px-6 py-2 bg-stitch-ink-dark text-white text-sm font-medium rounded-lg hover:bg-stitch-ink-dark/80 transition-colors"
        >
          Refresh Orders
        </button>
        <Link
          href="/"
          className="px-6 py-2 border border-stitch-border text-stitch-ink text-sm font-medium rounded-lg hover:bg-stitch-cream transition-colors"
        >
          Go Home
        </Link>
      </div>
    </div>
  );
}
