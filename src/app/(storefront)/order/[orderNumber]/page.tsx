import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { maskGhanaPhone } from "@/lib/phone";
import {
  isLocalPaystackSimulatorMode,
  verifyPaystackTransaction,
} from "@/lib/paystack";
import { confirmOrderPayment } from "@/lib/order-service";
import {
  OrderConfirmationClient,
  type OrderSummaryView,
} from "@/components/checkout/OrderConfirmationClient";

export const metadata: Metadata = {
  title: "Order Confirmation",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function OrderConfirmationPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { orderNumber } = await params;
  const sp = await searchParams;
  const reference =
    typeof sp.reference === "string"
      ? sp.reference
      : typeof sp.trxref === "string"
        ? sp.trxref
        : undefined;

  let order = await prisma.order.findUnique({
    where: { orderNumber },
    include: {
      items: true,
      payments: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!order) {
    notFound();
  }

  // Server-to-server Paystack check on initial callback load if webhook hasn't arrived yet
  if (
    order.status === "PENDING" &&
    reference &&
    !isLocalPaystackSimulatorMode()
  ) {
    const matched = order.payments.find((p) => p.reference === reference);
    if (matched) {
      try {
        const verified = await verifyPaystackTransaction(reference);
        await confirmOrderPayment({ reference, verified });
        const refreshed = await prisma.order.findUnique({
          where: { orderNumber },
          include: {
            items: true,
            payments: { orderBy: { createdAt: "desc" } },
          },
        });
        if (refreshed) order = refreshed;
      } catch {
        // Keep PENDING state for client polling
      }
    }
  }

  const latestPayment = order.payments[0] ?? null;

  const initialOrder: OrderSummaryView = {
    orderNumber: order.orderNumber,
    status: order.status,
    paymentStatus: latestPayment?.status ?? "INITIALIZED",
    customerName: order.customerName,
    customerPhoneMasked: maskGhanaPhone(order.customerPhone),
    deliveryCity: order.deliveryCity,
    deliveryRegion: order.deliveryRegion,
    paymentMethod: order.paymentMethod,
    momoNetwork: order.momoNetwork,
    subtotalPesewas: order.subtotalPesewas,
    deliveryFeePesewas: order.deliveryFeePesewas,
    totalPesewas: order.totalPesewas,
    paidAt: order.paidAt ? order.paidAt.toISOString() : null,
    items: order.items.map((i) => ({
      id: i.id,
      productName: i.productNameSnapshot,
      size: i.variantSizeSnapshot,
      design: i.variantDesignSnapshot,
      quantity: i.quantity,
      unitPricePesewas: i.unitPricePesewas,
      lineTotalPesewas: i.lineTotalPesewas,
    })),
  };

  return (
    <OrderConfirmationClient
      initialOrder={initialOrder}
      reference={reference}
    />
  );
}
