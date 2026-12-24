import React from "react";
import { AdminNav } from "@/components/admin/AdminNav";

export default function AdminLoading() {
  return (
    <div className="min-h-dvh bg-transparent text-alabaster">
      <AdminNav />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6 animate-pulse">
        <div className="space-y-2">
          <div className="h-3 w-28 bg-graphite rounded" />
          <div className="h-8 w-56 bg-graphite rounded" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 bg-charcoal border border-borderline rounded-2xl p-4"
            />
          ))}
        </div>
        <div className="h-64 bg-charcoal border border-borderline rounded-2xl" />
      </main>
    </div>
  );
}
