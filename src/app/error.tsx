"use client";

import React from "react";
import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-dvh flex items-center justify-center bg-transparent text-alabaster px-4">
      <div className="max-w-md w-full liquid-glass rounded-3xl p-8 text-center space-y-4">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-400">
          Something Went Wrong
        </p>
        <h1 className="font-display text-2xl font-bold">
          We hit a temporary snag
        </h1>
        <p className="text-sm text-ash">
          Please check your data connection or try refreshing the page. Your shopping bag is safely preserved.
        </p>
        <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={() => reset()}
            className="min-h-[44px] px-6 rounded-full liquid-btn-primary text-alabaster font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center cursor-pointer transition-all duration-300"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="min-h-[44px] px-6 rounded-full liquid-glass-pill text-alabaster text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center hover:bg-white/20 transition-all duration-300"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}

