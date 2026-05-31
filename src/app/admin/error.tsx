"use client";

import { useEffect } from "react";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Admin section error:", error);
  }, [error]);

  return (
    <div className="p-8 text-center min-h-[50vh] flex flex-col items-center justify-center">
      <div className="text-4xl mb-4">🛡️</div>
      <h2 className="text-xl font-semibold mb-2">Admin Dashboard Error</h2>
      <p className="text-sm text-stitch-muted max-w-md mx-auto mb-6">
        There was a problem loading the admin data. This might be a permissions issue or a temporary system glitch.
      </p>
      <button
        onClick={() => reset()}
        className="px-6 py-2 bg-stitch-ink-dark text-white text-sm font-medium rounded-lg hover:bg-stitch-ink-dark/80 transition-colors"
      >
        Reload Admin Panel
      </button>
    </div>
  );
}
