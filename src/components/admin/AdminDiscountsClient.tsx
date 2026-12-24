"use client";

import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { formatGhs } from "@/lib/pricing";

export interface DiscountCodeRow {
  id: string;
  code: string;
  type: string;
  value: number;
  startsAt: string | null;
  endsAt: string | null;
  usageLimit: number | null;
  usedCount: number;
  active: boolean;
}

export function AdminDiscountsClient({
  initialCodes,
}: {
  initialCodes: DiscountCodeRow[];
}) {
  const [codes, setCodes] = useState<DiscountCodeRow[]>(initialCodes);
  const [code, setCode] = useState("");
  const [type, setType] = useState<"PERCENTAGE" | "FIXED">("PERCENTAGE");
  const [value, setValue] = useState("10");
  const [usageLimit, setUsageLimit] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const numericValue =
        type === "FIXED"
          ? Math.round(Number(value) * 100)
          : Math.round(Number(value));
      const res = await fetch("/api/admin/discounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          type,
          value: numericValue,
          usageLimit: usageLimit ? Number(usageLimit) : null,
          endsAt: endsAt || null,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error?.message || "Failed to create discount code.");
      } else {
        setCodes((prev) => [data.data, ...prev]);
        setCode("");
        setUsageLimit("");
        setEndsAt("");
      }
    } catch {
      setError("Network error.");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (row: DiscountCodeRow) => {
    const res = await fetch(`/api/admin/discounts/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !row.active }),
    });
    if (res.ok) {
      setCodes((prev) =>
        prev.map((c) => (c.id === row.id ? { ...c, active: !c.active } : c))
      );
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/admin/discounts/${id}`, { method: "DELETE" });
    if (res.ok) {
      setCodes((prev) => prev.filter((c) => c.id !== id));
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleCreate}
        className="liquid-glass rounded-2xl p-5 space-y-4"
      >
        <h2 className="font-display text-base font-bold text-alabaster">
          Create Discount Code
        </h2>
        {error && (
          <p className="text-xs text-red-400">{error}</p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="text"
            required
            placeholder="CODE (e.g. DROP10)"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            className="min-h-[42px] px-3 bg-obsidian/80 border border-borderline rounded-xl text-xs text-alabaster"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value as "PERCENTAGE" | "FIXED")}
            className="min-h-[42px] px-3 bg-obsidian/80 border border-borderline rounded-xl text-xs text-alabaster"
          >
            <option value="PERCENTAGE">Percentage (%)</option>
            <option value="FIXED">Fixed Amount (GH₵)</option>
          </select>
          <input
            type="number"
            min="1"
            required
            placeholder={type === "PERCENTAGE" ? "Percent (e.g. 15)" : "Amount (GH₵)"}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="min-h-[42px] px-3 bg-obsidian/80 border border-borderline rounded-xl text-xs text-alabaster"
          />
          <input
            type="number"
            min="1"
            placeholder="Usage limit (optional)"
            value={usageLimit}
            onChange={(e) => setUsageLimit(e.target.value)}
            className="min-h-[42px] px-3 bg-obsidian/80 border border-borderline rounded-xl text-xs text-alabaster"
          />
          <input
            type="date"
            value={endsAt}
            onChange={(e) => setEndsAt(e.target.value)}
            className="min-h-[42px] px-3 bg-obsidian/80 border border-borderline rounded-xl text-xs text-alabaster"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="min-h-[42px] px-5 rounded-full liquid-btn-primary text-alabaster text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Create Code
        </button>
      </form>

      {/* Mobile Stacked Discount Cards */}
      <div className="md:hidden space-y-3">
        {codes.map((c) => (
          <div
            key={c.id}
            className="liquid-glass rounded-2xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-sm font-bold text-alabaster">
                {c.code}
              </span>
              <span className="text-sm font-semibold text-gold">
                {c.type === "PERCENTAGE" ? `${c.value}%` : formatGhs(c.value)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-ash">
              <span>
                Used: {c.usedCount} / {c.usageLimit ?? "∞"}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleActive(c)}
                  className={`min-h-[36px] px-3 rounded-full text-xs font-semibold ${
                    c.active
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-graphite text-ash"
                  }`}
                >
                  {c.active ? "Active" : "Inactive"}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(c.id)}
                  aria-label={`Delete ${c.code}`}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center text-ash hover:text-red-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block liquid-glass rounded-2xl overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-borderline text-ash uppercase">
            <tr>
              <th className="p-4">Code</th>
              <th className="p-4">Discount</th>
              <th className="p-4">Usage</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-borderline">
            {codes.map((c) => (
              <tr key={c.id}>
                <td className="p-4 font-mono font-bold text-alabaster">{c.code}</td>
                <td className="p-4 text-alabaster">
                  {c.type === "PERCENTAGE" ? `${c.value}%` : formatGhs(c.value)}
                </td>
                <td className="p-4 text-ash">
                  {c.usedCount} / {c.usageLimit ?? "∞"}
                </td>
                <td className="p-4">
                  <button
                    type="button"
                    onClick={() => toggleActive(c)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                      c.active
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-graphite text-ash"
                    }`}
                  >
                    {c.active ? "Active" : "Inactive"}
                  </button>
                </td>
                <td className="p-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    aria-label={`Delete ${c.code}`}
                    className="text-ash hover:text-red-400"
                  >
                    <Trash2 className="w-4 h-4 inline" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
