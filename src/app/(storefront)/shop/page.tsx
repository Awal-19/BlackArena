import React, { Suspense } from "react";
import type { Metadata } from "next";
import { ShopCatalogClient } from "@/components/product/ShopCatalogClient";

export const metadata: Metadata = {
  title: "Shop Collection",
  description:
    "Browse BlackArena heavyweight graphic tees, hoodies, tracksuits, and caps in Ghana Cedis (GH₵).",
};

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="h-24 bg-charcoal border border-borderline animate-pulse mb-8" />
        </div>
      }
    >
      <ShopCatalogClient />
    </Suspense>
  );
}
