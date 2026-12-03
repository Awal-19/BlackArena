import React from "react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-dvh flex items-center justify-center bg-transparent text-alabaster px-4">
      <div className="max-w-md w-full liquid-glass rounded-3xl p-8 text-center space-y-4">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">
          404 // Page Not Found
        </p>
        <h1 className="font-display text-2xl font-bold">
          This piece or page could not be found
        </h1>
        <p className="text-sm text-ash">
          The link may have expired or the drop may have been archived.
        </p>
        <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/shop"
            className="min-h-[44px] px-6 rounded-full liquid-btn-primary text-alabaster font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center transition-all duration-300"
          >
            Shop Collection
          </Link>
          <Link
            href="/"
            className="min-h-[44px] px-6 rounded-full liquid-glass-pill text-alabaster text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center hover:bg-white/20 transition-all duration-300"
          >
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}

