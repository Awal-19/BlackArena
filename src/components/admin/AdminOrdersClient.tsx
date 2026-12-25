"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  History,
  MessageCircle,
  PackageCheck,
  Phone,
  Smartphone,
  XCircle,
} from "lucide-react";
import { formatGhs } from "@/lib/pricing";

export interface AdminOrderAuditLogRow {
  id: string;
  previousStatus: string;
  newStatus: string;
  paymentStatus: string;
  momoReference: string | null;
  notes: string | null;
  amountPesewas: number;
  actorEmail: string;
  createdAt: string;
}

export interface AdminOrderRow {
  id: string;
  orderNumber: string;
  status:
    | "PENDING"
    | "AWAITING_PAYMENT"
    | "PAID"
    | "PROCESSING"
    | "COMPLETED"
    | "SHIPPED"
    | "DELIVERED"
    | "CANCELLED"
    | "EXPIRED";
  paymentStatus: string;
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
  processingAt: string | null;
  completedAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  refundedAt: string | null;
  refundedAmountPesewas: number;
  paymentReference: string | null;
  paymentNotes: string | null;
  paymentConfirmedBy: string | null;
  items: Array<{
    id: string;
    productName: string;
    size: string;
    design: string;
    sku: string;
    unitPricePesewas: number;
    quantity: number;
    lineTotalPesewas: number;
  }>;
  auditLogs: AdminOrderAuditLogRow[];
}

const STATUS_TABS = [
  { code: "ALL", label: "All Orders" },
  { code: "AWAITING_PAYMENT", label: "Awaiting Payment" },
  { code: "PENDING", label: "Pending" },
  { code: "PAID", label: "Paid" },
  { code: "PROCESSING", label: "Processing" },
  { code: "COMPLETED", label: "Completed" },
  { code: "CANCELLED", label: "Cancelled" },
] as const;

function getStatusBadgeClass(status: AdminOrderRow["status"]): string {
  switch (status) {
    case "PAID":
      return "border-emerald-500/40 bg-emerald-500/10 text-emerald-300";
    case "PROCESSING":
    case "SHIPPED":
      return "border-sky-500/40 bg-sky-500/10 text-sky-300";
    case "COMPLETED":
    case "DELIVERED":
      return "border-gold/50 bg-gold/15 text-gold";
    case "CANCELLED":
    case "EXPIRED":
      return "border-red-500/40 bg-red-500/10 text-red-300";
    default:
      return "border-amber-500/40 bg-amber-500/10 text-amber-300";
  }
}

export function AdminOrdersClient({
  initialOrders,
}: {
  initialOrders: AdminOrderRow[];
}) {
  const router = useRouter();
  const [orders, setOrders] = useState<AdminOrderRow[]>(initialOrders);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Per-order MoMo verification state
  const [momoRefs, setMomoRefs] = useState<Record<string, string>>({});
  const [momoNotes, setMomoNotes] = useState<Record<string, string>>({});
  const [momoNetworks, setMomoNetworks] = useState<Record<string, string>>({});
  const [expandedAudit, setExpandedAudit] = useState<Record<string, boolean>>({});
  const [refundOnCancel, setRefundOnCancel] = useState<Record<string, boolean>>({});

  const filtered = orders.filter((o) => {
    if (statusFilter !== "ALL" && o.status !== statusFilter) return false;

    if (fromDate) {
      const orderDay = o.createdAt.slice(0, 10);
      if (orderDay < fromDate) return false;
    }
    if (toDate) {
      const orderDay = o.createdAt.slice(0, 10);
      if (orderDay > toDate) return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const applyUpdatedOrder = (updated: AdminOrderRow) => {
    setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    router.refresh();
  };

  const mapApiOrder = (raw: Record<string, unknown>): AdminOrderRow => {
    const items = Array.isArray(raw.items) ? raw.items : [];
    const auditLogs = Array.isArray(raw.auditLogs) ? raw.auditLogs : [];
    const payments = Array.isArray(raw.payments) ? raw.payments : [];
    return {
      id: String(raw.id),
      orderNumber: String(raw.orderNumber),
      status: raw.status as AdminOrderRow["status"],
      paymentStatus: String(raw.paymentStatus ?? "UNPAID"),
      customerName: String(raw.customerName),
      customerPhone: String(raw.customerPhone),
      customerEmail: raw.customerEmail ? String(raw.customerEmail) : null,
      deliveryAddress: String(raw.deliveryAddress ?? ""),
      deliveryCity: String(raw.deliveryCity ?? ""),
      deliveryRegion: String(raw.deliveryRegion ?? ""),
      deliveryNotes: raw.deliveryNotes ? String(raw.deliveryNotes) : null,
      paymentMethod: (raw.paymentMethod as "MOMO" | "CARD") ?? "MOMO",
      momoNetwork: raw.momoNetwork ? String(raw.momoNetwork) : null,
      subtotalPesewas: Number(raw.subtotalPesewas ?? 0),
      deliveryFeePesewas: Number(raw.deliveryFeePesewas ?? 0),
      totalPesewas: Number(raw.totalPesewas ?? 0),
      stockNote: raw.stockNote ? String(raw.stockNote) : null,
      createdAt: String(raw.createdAt),
      paidAt: raw.paidAt ? String(raw.paidAt) : null,
      processingAt: raw.processingAt ? String(raw.processingAt) : null,
      completedAt: raw.completedAt ? String(raw.completedAt) : null,
      shippedAt: raw.shippedAt ? String(raw.shippedAt) : null,
      deliveredAt: raw.deliveredAt ? String(raw.deliveredAt) : null,
      cancelledAt: raw.cancelledAt ? String(raw.cancelledAt) : null,
      refundedAt: raw.refundedAt ? String(raw.refundedAt) : null,
      refundedAmountPesewas: Number(raw.refundedAmountPesewas ?? 0),
      paymentReference: raw.paymentReference
        ? String(raw.paymentReference)
        : (payments[0] as { reference?: string } | undefined)?.reference ?? null,
      paymentNotes: raw.paymentNotes ? String(raw.paymentNotes) : null,
      paymentConfirmedBy: raw.paymentConfirmedBy
        ? String(raw.paymentConfirmedBy)
        : null,
      items: items.map((i: Record<string, unknown>) => ({
        id: String(i.id),
        productName: String(i.productNameSnapshot ?? i.productName ?? ""),
        size: String(i.variantSizeSnapshot ?? i.size ?? ""),
        design: String(i.variantDesignSnapshot ?? i.design ?? ""),
        sku: String(i.skuSnapshot ?? i.sku ?? ""),
        unitPricePesewas: Number(i.unitPricePesewas ?? 0),
        quantity: Number(i.quantity ?? 0),
        lineTotalPesewas: Number(i.lineTotalPesewas ?? 0),
      })),
      auditLogs: auditLogs.map((l: Record<string, unknown>) => ({
        id: String(l.id),
        previousStatus: String(l.previousStatus),
        newStatus: String(l.newStatus),
        paymentStatus: String(l.paymentStatus),
        momoReference: l.momoReference ? String(l.momoReference) : null,
        notes: l.notes ? String(l.notes) : null,
        amountPesewas: Number(l.amountPesewas ?? 0),
        actorEmail: String(l.actorEmail),
        createdAt: String(l.createdAt),
      })),
    };
  };

  const handleConfirmPayment = async (order: AdminOrderRow) => {
    const momoReference = (momoRefs[order.id] ?? "").trim();
    if (momoReference.length < 3) {
      setError(
        `Enter the Mobile Money transaction reference for ${order.orderNumber} before confirming payment.`
      );
      return;
    }

    setUpdatingId(order.id);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/confirm-payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          momoReference,
          paymentNotes: (momoNotes[order.id] ?? "").trim(),
          momoNetwork: momoNetworks[order.id] || undefined,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.data) {
        throw new Error(
          json?.error?.message || "Failed to confirm Mobile Money payment."
        );
      }
      applyUpdatedOrder(mapApiOrder(json.data));
      setSuccessMsg(
        `Payment confirmed for ${order.orderNumber} (${formatGhs(order.totalPesewas)}).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not confirm payment.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleStatusChange = async (
    order: AdminOrderRow,
    nextStatus: "PROCESSING" | "COMPLETED" | "CANCELLED"
  ) => {
    setUpdatingId(order.id);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          notifyCustomer: false,
          markRefunded: Boolean(refundOnCancel[order.id]),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.data) {
        throw new Error(json?.error?.message || "Failed to update status.");
      }
      applyUpdatedOrder(mapApiOrder(json.data));
      setSuccessMsg(
        `Order ${order.orderNumber} updated to ${nextStatus.replace(/_/g, " ")}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update order.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Filter Bar */}
      <div className="space-y-3">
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search order #, customer name, or phone..."
            className="lg:col-span-5 min-h-[44px] px-3.5 bg-charcoal border border-borderline text-sm text-alabaster focus:outline-none focus:border-gold"
          />
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            aria-label="From date"
            className="lg:col-span-3 min-h-[44px] px-3 bg-charcoal border border-borderline text-xs text-alabaster focus:outline-none focus:border-gold"
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            aria-label="To date"
            className="lg:col-span-2 min-h-[44px] px-3 bg-charcoal border border-borderline text-xs text-alabaster focus:outline-none focus:border-gold"
          />
          <a
            href={`/api/admin/orders/export${statusFilter !== "ALL" ? `?status=${statusFilter}` : ""}`}
            className="lg:col-span-2 min-h-[44px] px-4 bg-charcoal border border-borderline text-xs font-semibold uppercase tracking-wider text-alabaster hover:border-gold inline-flex items-center justify-center transition-colors"
          >
            Export CSV
          </a>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3 bg-red-500/10 border border-red-500/40 text-xs text-red-300"
        >
          {error}
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="p-3 bg-emerald-500/10 border border-emerald-500/40 text-xs text-emerald-300"
        >
          {successMsg}
        </div>
      )}

      {/* Orders List (Mobile-friendly cards) */}
      {filtered.length === 0 ? (
        <div className="p-12 bg-charcoal border border-borderline text-center text-sm text-ash">
          No orders match your current filter.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((o) => {
            const isPaid = o.paymentStatus === "PAID" && Boolean(o.paidAt);
            const isAwaiting =
              o.status === "PENDING" || o.status === "AWAITING_PAYMENT";
            const isCancelled = o.status === "CANCELLED" || o.status === "EXPIRED";
            const isBusy = updatingId === o.id;
            const auditOpen = Boolean(expandedAudit[o.id]);

            return (
              <div
                key={o.id}
                className="bg-charcoal border border-borderline p-4 sm:p-5 space-y-4"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-borderline pb-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-gold">
                        {o.orderNumber}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 border ${getStatusBadgeClass(
                          o.status
                        )}`}
                      >
                        {o.status.replace(/_/g, " ")}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 border ${
                          o.paymentStatus === "PAID"
                            ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                            : o.paymentStatus === "REFUNDED"
                              ? "border-red-500/40 bg-red-500/10 text-red-300"
                              : "border-borderline bg-obsidian text-ash"
                        }`}
                      >
                        {o.paymentStatus}
                      </span>
                    </div>
                    <p className="text-xs text-ash">
                      Created: {new Date(o.createdAt).toLocaleString("en-GH")}
                    </p>
                  </div>

                  <div className="sm:text-right">
                    <p className="text-lg font-bold text-alabaster">
                      {formatGhs(o.totalPesewas)}
                    </p>
                    <p className="text-xs text-ash">
                      Mobile Money ({o.momoNetwork ?? "MoMo"})
                    </p>
                  </div>
                </div>

                {/* Customer Info */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
                  <div className="space-y-0.5">
                    <p className="font-semibold text-alabaster">{o.customerName}</p>
                    <p className="text-xs text-ash">{o.customerPhone}</p>
                    {o.deliveryNotes && (
                      <p className="text-xs text-ash/90 mt-1">
                        Note: {o.deliveryNotes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <a
                      href={`tel:${o.customerPhone}`}
                      className="min-h-[38px] px-3 bg-obsidian border border-borderline text-xs text-alabaster hover:border-gold inline-flex items-center gap-1.5"
                    >
                      <Phone className="w-3.5 h-3.5 text-gold" /> Call
                    </a>
                    <a
                      href={`https://wa.me/${o.customerPhone.replace(/\D/g, "")}?text=${encodeURIComponent(
                        `Hello ${o.customerName}, regarding your Black Arena order ${o.orderNumber} (${formatGhs(
                          o.totalPesewas
                        )}):`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[38px] px-3 bg-[#25D366]/15 border border-[#25D366]/40 text-xs text-emerald-300 hover:bg-[#25D366]/25 inline-flex items-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                    </a>
                  </div>
                </div>

                {/* Order Items */}
                <div className="bg-obsidian/70 border border-borderline p-3 space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-ash">
                    Order Items
                  </p>
                  <div className="divide-y divide-borderline/60 text-xs">
                    {o.items.map((item) => (
                      <div
                        key={item.id}
                        className="py-1.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-alabaster font-medium">
                            {item.quantity}x {item.productName}
                          </p>
                          <p className="text-ash">
                            {item.design} &bull;{" "}
                            {item.size === "ONE_SIZE" ? "One size" : item.size} &bull;{" "}
                            {formatGhs(item.unitPricePesewas)} each
                          </p>
                        </div>
                        <p className="font-semibold text-alabaster shrink-0">
                          {formatGhs(item.lineTotalPesewas)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Verified Payment Info */}
                {isPaid && o.paidAt && (
                  <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-xs space-y-1">
                    <p className="font-semibold text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      Mobile Money Payment Verified
                    </p>
                    <p className="text-alabaster">
                      Reference:{" "}
                      <span className="font-mono font-bold">
                        {o.paymentReference ?? "—"}
                      </span>
                    </p>
                    <p className="text-ash">
                      Confirmed by {o.paymentConfirmedBy ?? "Admin"} on{" "}
                      {new Date(o.paidAt).toLocaleString("en-GH")}
                    </p>
                    {o.paymentNotes && (
                      <p className="text-ash">Notes: {o.paymentNotes}</p>
                    )}
                  </div>
                )}

                {/* Manual Mobile Money Payment Verification Form */}
                {isAwaiting && (
                  <div className="p-3.5 bg-obsidian border border-amber-500/40 space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                      <Smartphone className="w-4 h-4" />
                      Manual Mobile Money Verification
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        value={momoRefs[o.id] ?? ""}
                        onChange={(e) =>
                          setMomoRefs((prev) => ({
                            ...prev,
                            [o.id]: e.target.value,
                          }))
                        }
                        placeholder="MoMo Transaction Ref *"
                        className="min-h-[42px] px-3 bg-charcoal border border-borderline text-xs text-alabaster focus:outline-none focus:border-gold"
                      />
                      <select
                        value={momoNetworks[o.id] ?? ""}
                        onChange={(e) =>
                          setMomoNetworks((prev) => ({
                            ...prev,
                            [o.id]: e.target.value,
                          }))
                        }
                        aria-label="MoMo Network"
                        className="min-h-[42px] px-3 bg-charcoal border border-borderline text-xs text-alabaster focus:outline-none focus:border-gold"
                      >
                        <option value="">Network (Optional)</option>
                        <option value="MTN">MTN MoMo</option>
                        <option value="TELECEL">Telecel Cash</option>
                        <option value="AT">AT Money</option>
                      </select>
                      <input
                        type="text"
                        value={momoNotes[o.id] ?? ""}
                        onChange={(e) =>
                          setMomoNotes((prev) => ({
                            ...prev,
                            [o.id]: e.target.value,
                          }))
                        }
                        placeholder="Payment notes (optional)"
                        className="min-h-[42px] px-3 bg-charcoal border border-borderline text-xs text-alabaster focus:outline-none focus:border-gold"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleConfirmPayment(o)}
                      className="w-full sm:w-auto min-h-[42px] px-5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {isBusy
                        ? "Confirming..."
                        : `Confirm Payment (${formatGhs(o.totalPesewas)})`}
                    </button>
                  </div>
                )}

                {/* Order Fulfillment & Cancellation Actions */}
                {!isCancelled && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {isPaid && o.status === "PAID" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(o, "PROCESSING")}
                        className="min-h-[40px] px-4 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Clock className="w-3.5 h-3.5" /> Start Processing
                      </button>
                    )}

                    {isPaid &&
                      (o.status === "PAID" || o.status === "PROCESSING") && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatusChange(o, "COMPLETED")}
                          className="min-h-[40px] px-4 bg-gold hover:bg-gold-light disabled:opacity-50 text-alabaster text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <PackageCheck className="w-3.5 h-3.5" /> Mark Completed
                        </button>
                      )}

                    {o.status !== "COMPLETED" && (
                      <div className="flex flex-wrap items-center gap-2 ml-auto">
                        {isPaid && (
                          <label className="inline-flex items-center gap-1.5 text-xs text-ash cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(refundOnCancel[o.id])}
                              onChange={(e) =>
                                setRefundOnCancel((prev) => ({
                                  ...prev,
                                  [o.id]: e.target.checked,
                                }))
                              }
                            />
                            Mark Refunded
                          </label>
                        )}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatusChange(o, "CANCELLED")}
                          className="min-h-[40px] px-3.5 bg-obsidian border border-red-500/40 text-xs font-semibold uppercase tracking-wider text-red-300 hover:bg-red-500/10 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Cancel Order
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Audit History */}
                {o.auditLogs.length > 0 && (
                  <div className="pt-1 border-t border-borderline/60">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedAudit((prev) => ({
                          ...prev,
                          [o.id]: !prev[o.id],
                        }))
                      }
                      className="text-xs text-ash hover:text-gold inline-flex items-center gap-1.5 cursor-pointer py-1"
                    >
                      <History className="w-3.5 h-3.5" />
                      {auditOpen
                        ? "Hide Payment & Status History"
                        : `View Payment & Status History (${o.auditLogs.length})`}
                    </button>

                    {auditOpen && (
                      <div className="mt-2 space-y-1.5 text-xs bg-obsidian/60 border border-borderline p-3">
                        {o.auditLogs.map((log) => (
                          <div
                            key={log.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-borderline/40 last:border-b-0 pb-1.5 last:pb-0"
                          >
                            <div>
                              <span className="font-semibold text-alabaster">
                                {log.previousStatus} &rarr; {log.newStatus}
                              </span>{" "}
                              <span className="text-ash">
                                ({log.paymentStatus}) by {log.actorEmail}
                              </span>
                              {log.momoReference && (
                                <span className="text-gold font-mono ml-1.5">
                                  Ref: {log.momoReference}
                                </span>
                              )}
                              {log.notes && (
                                <p className="text-ash">{log.notes}</p>
                              )}
                            </div>
                            <span className="text-[11px] text-ash shrink-0">
                              {new Date(log.createdAt).toLocaleString("en-GH")}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
