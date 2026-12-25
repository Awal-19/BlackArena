import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminSessionFromRequest } from "@/lib/auth";
import { adminOrderUpdateSchema } from "@/lib/validations";
import { jsonError, zodValidationError } from "@/lib/api-response";
import { sendOrderStatusUpdateNotification } from "@/lib/notifications";

const FULFILLMENT_STATUSES = new Set([
  "PROCESSING",
  "COMPLETED",
  "SHIPPED",
  "DELIVERED",
]);

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSessionFromRequest(request);
  if (!session) {
    return jsonError("UNAUTHORIZED", "Admin authentication required.", 401);
  }

  const { id } = await context.params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: true,
      payments: { orderBy: { createdAt: "desc" } },
      auditLogs: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!order) {
    return jsonError("NOT_FOUND", "Order not found.", 404);
  }

  return NextResponse.json({ data: order });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSessionFromRequest(request);
  if (!session) {
    return jsonError("UNAUTHORIZED", "Admin authentication required.", 401);
  }

  const { id } = await context.params;
  const order = await prisma.order.findUnique({ where: { id } });

  if (!order) {
    return jsonError("NOT_FOUND", "Order not found.", 404);
  }

  const body = await request.json().catch(() => null);
  const parsed = adminOrderUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return zodValidationError(parsed.error);
  }

  const { status, notifyCustomer, notes, markRefunded } = parsed.data;

  if (status === "PAID") {
    return jsonError(
      "USE_CONFIRM_PAYMENT",
      "Use the Confirm Payment action with a Mobile Money reference to mark an order as Paid.",
      400
    );
  }

  const isOrderPaid = order.paymentStatus === "PAID" || Boolean(order.paidAt);

  // Prevent processing/completing/shipping unpaid orders
  if (FULFILLMENT_STATUSES.has(status) && !isOrderPaid) {
    return jsonError(
      "INVALID_STATUS_TRANSITION",
      "Cannot mark an unpaid order as Processing or Completed. Confirm Mobile Money payment first.",
      400
    );
  }

  const now = new Date();
  const isRefunding = status === "CANCELLED" && isOrderPaid && markRefunded;

  const updated = await prisma.$transaction(async (tx) => {
    const nextOrder = await tx.order.update({
      where: { id },
      data: {
        status,
        processingAt:
          status === "PROCESSING" && !order.processingAt
            ? now
            : order.processingAt,
        completedAt:
          status === "COMPLETED" && !order.completedAt
            ? now
            : order.completedAt,
        shippedAt:
          status === "SHIPPED" && !order.shippedAt ? now : order.shippedAt,
        deliveredAt:
          (status === "DELIVERED" || status === "COMPLETED") &&
          !order.deliveredAt
            ? now
            : order.deliveredAt,
        cancelledAt:
          status === "CANCELLED" && !order.cancelledAt
            ? now
            : order.cancelledAt,
        paymentStatus: isRefunding ? "REFUNDED" : order.paymentStatus,
        refundedAt: isRefunding ? now : order.refundedAt,
        refundedAmountPesewas: isRefunding
          ? order.totalPesewas
          : order.refundedAmountPesewas,
      },
      include: {
        items: true,
        payments: { orderBy: { createdAt: "desc" }, take: 5 },
        auditLogs: { orderBy: { createdAt: "desc" }, take: 15 },
      },
    });

    await tx.paymentAuditLog.create({
      data: {
        orderId: id,
        previousStatus: order.status,
        newStatus: status,
        paymentStatus: nextOrder.paymentStatus,
        momoReference: order.paymentReference,
        notes:
          notes ||
          (isRefunding
            ? "Order cancelled and marked as refunded."
            : `Order status changed from ${order.status} to ${status}.`),
        amountPesewas: order.totalPesewas,
        actorEmail: session.email,
      },
    });

    return nextOrder;
  });

  if (
    notifyCustomer &&
    (status === "SHIPPED" || status === "DELIVERED") &&
    order.status !== status
  ) {
    await sendOrderStatusUpdateNotification({
      orderNumber: updated.orderNumber,
      customerName: updated.customerName,
      customerPhone: updated.customerPhone,
      customerEmail: updated.customerEmail,
      status,
    });
  }

  return NextResponse.json({ data: updated });
}
