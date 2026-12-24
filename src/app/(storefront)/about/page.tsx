import React from "react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About BlackArena & Size Guide",
  description:
    "Discover BlackArena's Accra design philosophy, heavyweight textile standards, and streetwear sizing guide.",
};

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20 space-y-14">
      {/* Manifesto */}
      <section className="space-y-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
          Our Story // Accra, Ghana
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-alabaster leading-tight">
          BUILT FOR PRESENCE. ENGINEERED FOR GHANA.
        </h1>
        <p className="text-base text-ash leading-relaxed">
          Born in Accra, <strong className="text-alabaster">BlackArena</strong> strips away noise in favour of architectural proportion, breathable heavyweight cottons, and restrained Obsidian, Off-White, and Metallic Gold detailing.
        </p>
        <p className="text-base text-ash leading-relaxed">
          Every drop is produced in limited runs—ranging from 300 GSM combed boxy tees tuned for tropical warmth to 450 GSM French terry hoodies and coordinated two-piece sets designed for effortless transition from studio to night.
        </p>
      </section>

      {/* Craft Pillars */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-charcoal border border-borderline p-6">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-gold">
            01 // Heavyweight Textiles
          </h2>
          <p className="text-xs text-ash mt-2 leading-relaxed">
            Pre-shrunk 100% combed cotton and dense loop-back terry that hold their boxy collar and drape wash after wash.
          </p>
        </div>
        <div className="bg-charcoal border border-borderline p-6">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-gold">
            02 // Limited Accra Drops
          </h2>
          <p className="text-xs text-ash mt-2 leading-relaxed">
            Small-batch releases with transparent real-time variant stock so every piece remains distinct.
          </p>
        </div>
        <div className="bg-charcoal border border-borderline p-6">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-gold">
            03 // Frictionless Access
          </h2>
          <p className="text-xs text-ash mt-2 leading-relaxed">
            Direct WhatsApp ordering built for Ghana—confirm availability, delivery, and payment in chat across all 16 regions.
          </p>
        </div>
      </section>

      {/* Size Guide */}
      <section id="size-guide" className="bg-charcoal border border-borderline p-6 sm:p-8 space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-gold">
            Measurements
          </p>
          <h2 className="font-display text-2xl font-bold text-alabaster mt-1">
            Size &amp; Fit Guide
          </h2>
          <p className="text-sm text-ash mt-1">
            All tops and hoodies feature a relaxed streetwear silhouette. Size down if you prefer a closer tailored fit.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-borderline text-xs uppercase tracking-wider text-gold">
                <th className="py-3 pr-4">Size</th>
                <th className="py-3 px-4">Chest (cm)</th>
                <th className="py-3 px-4">Body Length (cm)</th>
                <th className="py-3 pl-4">Shoulder (cm)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderline text-alabaster">
              <tr><td className="py-3 pr-4 font-semibold">XS</td><td className="py-3 px-4">102</td><td className="py-3 px-4">68</td><td className="py-3 pl-4">50</td></tr>
              <tr><td className="py-3 pr-4 font-semibold">S</td><td className="py-3 px-4">108</td><td className="py-3 px-4">70</td><td className="py-3 pl-4">52</td></tr>
              <tr><td className="py-3 pr-4 font-semibold">M</td><td className="py-3 px-4">114</td><td className="py-3 px-4">72</td><td className="py-3 pl-4">54</td></tr>
              <tr><td className="py-3 pr-4 font-semibold">L</td><td className="py-3 px-4">120</td><td className="py-3 px-4">75</td><td className="py-3 pl-4">56</td></tr>
              <tr><td className="py-3 pr-4 font-semibold">XL</td><td className="py-3 px-4">126</td><td className="py-3 px-4">77</td><td className="py-3 pl-4">58</td></tr>
              <tr><td className="py-3 pr-4 font-semibold">XXL</td><td className="py-3 px-4">132</td><td className="py-3 px-4">79</td><td className="py-3 pl-4">60</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <div>
        <Link
          href="/shop"
          className="inline-flex items-center justify-center min-h-[48px] px-8 bg-gold text-alabaster font-bold text-xs uppercase tracking-wider hover:bg-gold-light transition-colors"
        >
          Explore the Collection
        </Link>
      </div>
    </div>
  );
}

