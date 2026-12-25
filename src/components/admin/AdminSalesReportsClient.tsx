"use client";

import React, { useState } from "react";
import { BarChart3 } from "lucide-react";
import { formatGhs } from "@/lib/pricing";
import type { SalesPeriodBucket } from "@/lib/sales";

export function AdminSalesReportsClient({
  dailySales,
  weeklySales,
  monthlySales,
}: {
  dailySales: SalesPeriodBucket[];
  weeklySales: SalesPeriodBucket[];
  monthlySales: SalesPeriodBucket[];
}) {
  const [tab, setTab] = useState<"daily" | "weekly" | "monthly">("daily");

  const activeRows =
    tab === "daily" ? dailySales : tab === "weekly" ? weeklySales : monthlySales;

  return (
    <section className="liquid-glass rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-borderline pb-3">
        <h2 className="font-display text-base font-bold uppercase tracking-wider inline-flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-gold" />
          Sales Reports (Confirmed Paid)
        </h2>

        <div className="inline-flex border border-borderline bg-obsidian p-0.5 self-start sm:self-auto">
          {(["daily", "weekly", "monthly"] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-3 py-1.5 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                tab === key
                  ? "bg-gold text-alabaster"
                  : "text-ash hover:text-alabaster"
              }`}
            >
              {key}
            </button>
          ))}
        </div>
      </div>

      {activeRows.length === 0 ? (
        <p className="text-sm text-ash py-8 text-center">
          No verified paid sales recorded for this period yet.
        </p>
      ) : (
        <div className="divide-y divide-borderline text-sm">
          {activeRows.map((row) => (
            <div
              key={row.period}
              className="py-2.5 flex items-center justify-between gap-4"
            >
              <div>
                <p className="font-medium text-alabaster">{row.label}</p>
                <p className="text-xs text-ash">
                  {row.ordersCount} verified {row.ordersCount === 1 ? "order" : "orders"}
                </p>
              </div>
              <p className="font-bold text-gold shrink-0">
                {formatGhs(row.revenuePesewas)}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
