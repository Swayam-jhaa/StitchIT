import type { Metadata } from "next";
import { AlterationsClient } from "./AlterationsClient";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Alterations & Repair — StitchIT",
  description: "Request alteration or repair services for your garments. Upload photos, describe the issue, and receive a quote.",
};

export default function AlterationsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-stitch-surface flex items-center justify-center">
          <div className="text-center">
            <div className="w-10 h-10 border-4 border-stitch-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-sm text-stitch-muted font-medium">Loading form...</p>
          </div>
        </div>
      }
    >
      <AlterationsClient />
    </Suspense>
  );
}
