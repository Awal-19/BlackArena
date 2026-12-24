"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, MessageCircle, Phone, Truck } from "lucide-react";
import { formatGhs, getRegionLabel } from "@/lib/pricing";

export interface AdminOrderRow {
  id: string;
  orderNumber: string;
  status: "PENDING" | "PAID" | "SHIPPED" | "DELIVERED" | "CANCELLED" | "EXPIRED";
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  deliveryAddress: string;
  deliveryCity: string;
  deliveryRegion: string;
  deliveryNotes: string | null;
  paymentMethod: "MOMO" | "CARD";
  momoNetwork: string | null;
  subtotalPesewas: number;
  deliveryFeePesewas: number;
  totalPesewas: number;
  stockNote: string | null;
  createdAt: string;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  paymentReference: string | null;
  items: Array<{
    id: string;
    productName: string;
    size: string;
    design: string;
    sku: string;
    quantity: number;
    lineTotalPesewas: number;
  }>;
}

const STATUS_TABS = [
  { code: "ALL", label: "All Orders" },
  { code: "PAID", label: "Paid (Ready to Ship)" },
  { code: "SHIPPED", label: "Shipped" },
  { code: "DELIVERED", label: "Delivered" },
  { code: "PENDING", label: "Pending Payment" },
  { code: "CANCELLED", label: "Cancelled" },
] as const;

export function AdminOrdersClient({
  initialOrders,
}: {
  initialOrders: AdminOrderRow[];
}) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = initialOrders.filter((o) => {
    if (statusFilter !== "ALL" && o.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        o.deliveryCity.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleStatusChange = async (
    orderId: string,
    nextStatus: "SHIPPED" | "DELIVERED" | "CANCELLED"
  ) => {
    setUpdatingId(orderId);
    setError(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, notifyCustomer: true }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(json?.error?.message || "Failed to update status.");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update order.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.code}
              type="button"
              onClick={() => setStatusFilter(tab.code)}
              className={`min-h-[38px] px-3.5 text-xs font-semibold uppercase tracking-wider border cursor-pointer transition-colors ${
                statusFilter === tab.code
                  ? "bg-gold text-alabaster border-gold"
                  : "bg-charcoal text-ash border-borderline hover:text-alabaster"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search order #, buyer name, or phone..."
            className="w-full lg:w-72 min-h-[44px] px-3.5 bg-charcoal border border-borderline text-sm text-alabaster focus:outline-none focus:border-gold"
          />
          <a
            href={`/api/admin/orders/export${statusFilter !== "ALL" ? `?status=${statusFilter}` : ""}`}
            className="min-h-[44px] px-4 bg-charcoal border border-borderline text-xs font-semibold uppercase tracking-wider text-alabaster hover:border-gold inline-flex items-center justify-center shrink-0 transition-colors"
          >
            Export CSV
          </a>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-500/10 border border-red-500/40 text-xs text-red-300">
          {error}
        </div>
      )}

      {/* Orders List */}
      {filtered.length === 0 ? (
        <div className="p-12 bg-charcoal border border-borderline text-center text-sm text-ash">
          No orders match your current filter.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((o) => {
            const waDigits = o.customerPhone.replace(/^\+/, "");
            return (
              <div
                key={o.id}
                className="bg-charcoal border border-borderline p-5 sm:p-6 space-y-4"
              >
                {/* Order Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-borderline pb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-base font-bold text-gold">
                        {o.orderNumber}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider border ${
                          o.status === "PAID"
                            ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-400"
                            : o.status === "SHIPPED"
                              ? "border-sky-500/40 bg-sky-500/15 text-sky-300"
                              : o.status === "DELIVERED"
                                ? "border-gold/50 bg-gold/15 text-gold"
                                : o.status === "PENDING"
                                  ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                                  : "border-borderline bg-graphite text-ash"
                        }`}
                      >
                        {o.status}
                      </span>
                      <span className="text-xs text-ash">
                        {new Date(o.createdAt).toLocaleString("en-GH")}
                      </span>
                    </div>

                    {o.paymentReference && (
                      <p className="text-xs text-ash">
                        Paystack Ref:{" "}
                        <span className="font-mono text-alabaster/80">
                          {o.paymentReference}
                        </span>{" "}
                        &bull; {o.paymentMethod}
                        {o.momoNetwork ? ` (${o.momoNetwork})` : ""}
                      </p>
                    )}
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-lg font-bold text-alabaster">
                      {formatGhs(o.totalPesewas)}
                    </p>
                    <p className="text-xs text-ash">
                      Items {formatGhs(o.subtotalPesewas)} + Delivery{" "}
                      {formatGhs(o.deliveryFeePesewas)}
                    </p>
                  </div>
                </div>

                {o.stockNote && (
                  <div className="p-3 bg-amber-500/10 border border-amber-500/40 text-xs text-amber-300 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{o.stockNote}</span>
                  </div>
                )}

                {/* Customer & Packing Columns */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-gold">
                      Customer &amp; Delivery Destination
                    </p>
                    <p className="font-semibold text-alabaster">
                      {o.customerName}
                    </p>
                    <p className="text-ash text-xs">
                      {o.deliveryAddress}, {o.deliveryCity},{" "}
                      {getRegionLabel(o.deliveryRegion)}
                    </p>
                    {o.deliveryNotes && (
                      <p className="text-xs text-amber-200/90 italic">
                        Note: &ldquo;{o.deliveryNotes}&rdquo;
                      </p>
                    )}

                    <div className="flex flex-wrap gap-2 pt-2">
                      <a
                        href={`tel:${o.customerPhone}`}
                        className="px-3 py-1.5 bg-graphite border border-borderline text-xs text-alabaster hover:border-gold inline-flex items-center gap-1.5"
                      >
                        <Phone className="w-3.5 h-3.5 text-gold" />
                        {o.customerPhone}
                      </a>
                      <a
                        href={`https://wa.me/${waDigits}?text=${encodeURIComponent(`Hi ${o.customerName.split(" ")[0]}, this is BlackArena regarding your order ${o.orderNumber}.`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 bg-graphite border border-borderline text-xs text-alabaster hover:border-gold inline-flex items-center gap-1.5"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                        WhatsApp Buyer
                      </a>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-gold">
                      Items to Pack
                    </p>
                    <ul className="space-y-1.5 text-xs">
                      {o.items.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between bg-obsidian px-3 py-2 border border-borderline"
                        >
                          <div>
                            <span className="font-semibold text-alabaster">
                              {item.quantity} &times; {item.productName}
                            </span>
                            <div className="text-ash">
                              Size: {item.size} &bull; {item.design} ({item.sku})
                            </div>
                          </div>
                          <span className="font-semibold text-alabaster">
                            {formatGhs(item.lineTotalPesewas)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Fulfillment Action Buttons */}
                <div className="pt-3 border-t border-borderline flex flex-wrap items-center justify-end gap-2.5">
                  {o.status === "PAID" && (
                    <button
                      type="button"
                      disabled={updatingId === o.id}
                      onClick={() => handleStatusChange(o.id, "SHIPPED")}
                      className="min-h-[40px] px-4 bg-gold text-alabaster font-bold text-xs uppercase tracking-wider inline-flex items-center gap-1.5 hover:bg-gold-light cursor-pointer"
                    >
                      <Truck className="w-4 h-4" />
                      {updatingId === o.id ? "Updating..." : "Mark as Shipped"}
                    </button>
                  )}

                  {(o.status === "PAID" || o.status === "SHIPPED") && (
                    <button
                      type="button"
                      disabled={updatingId === o.id}
                      onClick={() => handleStatusChange(o.id, "DELIVERED")}
                      className="min-h-[40px] px-4 bg-emerald-500 text-obsidian font-bold text-xs uppercase tracking-wider inline-flex items-center gap-1.5 hover:bg-emerald-400 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {updatingId === o.id ? "Updating..." : "Mark as Delivered"}
                    </button>
                  )}

                  {o.status === "PENDING" && (
                    <button
                      type="button"
                      disabled={updatingId === o.id}
                      onClick={() => handleStatusChange(o.id, "CANCELLED")}
                      className="min-h-[38px] px-3.5 bg-graphite border border-borderline text-xs text-ash hover:text-red-400 cursor-pointer"
                    >
                      Cancel Unpaid Order
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

