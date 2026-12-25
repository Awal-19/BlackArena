import React from "react";
import { redirect } from "next/navigation";
import { getAdminSessionFromCookies } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AdminNav } from "@/components/admin/AdminNav";
import {
  type AdminOrderRow,
  AdminOrdersClient,
} from "@/components/admin/AdminOrdersClient";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const session = await getAdminSessionFromCookies();
  if (!session) {
    redirect("/admin/login");
  }

  const ordersRaw = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      items: true,
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
      auditLogs: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });

  const orders: AdminOrderRow[] = ordersRaw.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    status: o.status,
    paymentStatus: o.paymentStatus,
    customerName: o.customerName,
    customerPhone: o.customerPhone,
    customerEmail: o.customerEmail,
    deliveryAddress: o.deliveryAddress,
    deliveryCity: o.deliveryCity,
    deliveryRegion: o.deliveryRegion,
    deliveryNotes: o.deliveryNotes,
    paymentMethod: o.paymentMethod,
    momoNetwork: o.momoNetwork,
    subtotalPesewas: o.subtotalPesewas,
    deliveryFeePesewas: o.deliveryFeePesewas,
    totalPesewas: o.totalPesewas,
    stockNote: o.stockNote,
    createdAt: o.createdAt.toISOString(),
    paidAt: o.paidAt ? o.paidAt.toISOString() : null,
    processingAt: o.processingAt ? o.processingAt.toISOString() : null,
    completedAt: o.completedAt ? o.completedAt.toISOString() : null,
    shippedAt: o.shippedAt ? o.shippedAt.toISOString() : null,
    deliveredAt: o.deliveredAt ? o.deliveredAt.toISOString() : null,
    cancelledAt: o.cancelledAt ? o.cancelledAt.toISOString() : null,
    refundedAt: o.refundedAt ? o.refundedAt.toISOString() : null,
    refundedAmountPesewas: o.refundedAmountPesewas,
    paymentReference: o.paymentReference ?? o.payments[0]?.reference ?? null,
    paymentNotes: o.paymentNotes ?? null,
    paymentConfirmedBy: o.paymentConfirmedBy ?? null,
    items: o.items.map((i) => ({
      id: i.id,
      productName: i.productNameSnapshot,
      size: i.variantSizeSnapshot,
      design: i.variantDesignSnapshot,
      sku: i.skuSnapshot,
      unitPricePesewas: i.unitPricePesewas,
      quantity: i.quantity,
      lineTotalPesewas: i.lineTotalPesewas,
    })),
    auditLogs: o.auditLogs.map((log) => ({
      id: log.id,
      previousStatus: log.previousStatus,
      newStatus: log.newStatus,
      paymentStatus: log.paymentStatus,
      momoReference: log.momoReference,
      notes: log.notes,
      amountPesewas: log.amountPesewas,
      actorEmail: log.actorEmail,
      createdAt: log.createdAt.toISOString(),
    })),
  }));

  return (
    <div className="min-h-dvh bg-transparent text-alabaster">
      <AdminNav />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-gold">
            Sales Verification &amp; Fulfillment
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">
            Orders ({orders.length})
          </h1>
        </div>

        <AdminOrdersClient initialOrders={orders} />
      </main>
    </div>
  );
}
