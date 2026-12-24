"use client";

import React, { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { CATEGORIES } from "@/lib/constants";

const PRICE_RANGES = [
  { label: "All Prices", min: "", max: "" },
  { label: "Under GHS 300", min: "", max: "300" },
  { label: "GHS 300 – GHS 600", min: "300", max: "600" },
  { label: "GHS 600+", min: "600", max: "" },
] as const;

export function ShopFilterControls() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentQ = searchParams.get("q") ?? "";
  const currentCategory = searchParams.get("category") ?? "";
  const currentMin = searchParams.get("minPriceGhs") ?? "";
  const currentMax = searchParams.get("maxPriceGhs") ?? "";
  const currentSort = searchParams.get("sort") ?? "newest";

  const [searchInput, setSearchInput] = useState(currentQ);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const pushFilters = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (!v) {
        next.delete(k);
      } else {
        next.set(k, v);
      }
    }
    next.delete("page");
    startTransition(() => {
      const qs = next.toString();
      router.push(qs ? `/shop?${qs}` : "/shop");
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    pushFilters({ q: searchInput.trim() || null });
  };

  const resetAll = () => {
    setSearchInput("");
    startTransition(() => {
      router.push("/shop");
    });
  };

  const hasActiveFilters = Boolean(
    currentQ || currentCategory || currentMin || currentMax || currentSort !== "newest"
  );

  return (
    <div className="space-y-4 mb-8">
      {/* Top Row: Search + Sort + Mobile Filter Button */}
      <div className="flex flex-col sm:flex-row gap-3">
        <form onSubmit={handleSearchSubmit} className="relative flex-1">
          <Search className="w-4 h-4 text-ash absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search tees, hoodies, sets, caps..."
            aria-label="Search clothing catalog"
            className="w-full min-h-[46px] pl-10 pr-20 bg-charcoal border border-borderline text-alabaster placeholder:text-ash focus:outline-none focus:border-gold"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                pushFilters({ q: null });
              }}
              aria-label="Clear search"
              className="absolute right-16 top-1/2 -translate-y-1/2 p-1.5 text-ash hover:text-alabaster"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="submit"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1.5 bg-graphite border border-borderline text-xs font-semibold uppercase tracking-wider text-alabaster hover:border-gold"
          >
            Find
          </button>
        </form>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMobileSheetOpen(!mobileSheetOpen)}
            className="lg:hidden min-h-[46px] px-4 bg-charcoal border border-borderline text-xs font-semibold uppercase tracking-wider text-alabaster inline-flex items-center gap-2"
          >
            <SlidersHorizontal className="w-4 h-4 text-gold" />
            Filters
          </button>

          <select
            aria-label="Sort products"
            value={currentSort}
            onChange={(e) => pushFilters({ sort: e.target.value })}
            className="flex-1 sm:flex-none min-h-[46px] px-3.5 bg-charcoal border border-borderline text-sm text-alabaster focus:outline-none focus:border-gold"
          >
            <option value="newest">Sort: Newest Arrivals</option>
            <option value="price_asc">Price: Low to High (GHS)</option>
            <option value="price_desc">Price: High to Low (GHS)</option>
          </select>
        </div>
      </div>

      {/* Category Tabs (Always visible on mobile & desktop) + Price Filter Chips */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Categories */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => pushFilters({ category: null })}
            className={`min-h-[42px] px-3.5 text-xs font-semibold uppercase tracking-wider border transition-colors ${
              !currentCategory
                ? "bg-gold text-alabaster border-gold"
                : "bg-charcoal text-ash border-borderline hover:text-alabaster"
            }`}
          >
            All
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() =>
                pushFilters({
                  category: currentCategory === cat.slug ? null : cat.slug,
                })
              }
              className={`min-h-[42px] px-3.5 text-xs font-semibold uppercase tracking-wider border transition-colors ${
                currentCategory === cat.slug
                  ? "bg-gold text-alabaster border-gold"
                  : "bg-charcoal text-ash border-borderline hover:text-alabaster"
              }`}
            >
              {cat.shortName}
            </button>
          ))}
        </div>

        {/* Price Chips (Always visible on desktop, toggleable on mobile via Filters button) */}
        <div
          className={`${
            mobileSheetOpen ? "flex" : "hidden lg:flex"
          } flex-wrap items-center gap-2 p-3 lg:p-0 bg-charcoal lg:bg-transparent border lg:border-0 border-borderline`}
        >
          {PRICE_RANGES.map((range) => {
            const active =
              currentMin === range.min && currentMax === range.max;
            return (
              <button
                key={range.label}
                type="button"
                onClick={() =>
                  pushFilters({
                    minPriceGhs: range.min || null,
                    maxPriceGhs: range.max || null,
                  })
                }
                className={`min-h-[38px] px-3 text-xs border transition-colors ${
                  active
                    ? "border-gold text-gold bg-graphite font-semibold"
                    : "border-borderline text-ash bg-charcoal hover:text-alabaster"
                }`}
              >
                {range.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Filter Status & Reset */}
      {hasActiveFilters && (
        <div className="flex items-center justify-between text-xs text-ash pt-1">
          <span>
            {isPending ? "Updating catalog..." : "Showing filtered results"}
          </span>
          <button
            type="button"
            onClick={resetAll}
            className="text-gold hover:underline font-medium"
          >
            Reset all filters
          </button>
        </div>
      )}
    </div>
  );
}

