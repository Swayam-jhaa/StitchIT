"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error for observability
    console.error("Unhandled Application Exception:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#FBFBFA] flex flex-col items-center justify-center p-6 text-center select-none">
      <div className="max-w-md w-full bg-white border border-[#EBEAE6] rounded-2xl p-8 shadow-sm space-y-6">
        <div className="text-5xl">🧵</div>
        
        <div className="space-y-2">
          <h1 className="font-serif text-2xl font-light text-[#1F1F1E]">
            Something went wrong
          </h1>
          <p className="text-xs text-[#73726F] leading-relaxed">
            An unexpected error occurred while rendering this page. Our tailors are looking into it!
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <button
            onClick={() => reset()}
            className="bg-[#1F1F1E] hover:bg-[#2F2F2E] text-white font-medium text-xs px-5 py-2.5 rounded-xl transition-colors cursor-pointer"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="border border-[#EBEAE6] hover:bg-[#FBFBFA] text-[#1F1F1E] font-medium text-xs px-5 py-2.5 rounded-xl transition-colors inline-block"
          >
            Go Home
          </Link>
        </div>
      </div>
    </div>
  );
}
