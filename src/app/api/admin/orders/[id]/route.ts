import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminSessionFromRequest } from "@/lib/auth";
import { adminOrderUpdateSchema } from "@/lib/validations";
import { jsonError, zodValidationError } from "@/lib/api-response";
import { sendOrderStatusUpdateNotification } from "@/lib/notifications";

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

  const { status, notifyCustomer } = parsed.data;

  // Prevent shipping/delivering unpaid orders
  if (
    (status === "SHIPPED" || status === "DELIVERED") &&
    order.status === "PENDING"
  ) {
    return jsonError(
      "INVALID_STATUS_TRANSITION",
      "Cannot mark an unpaid PENDING order as Shipped or Delivered.",
      400
    );
  }

  const now = new Date();
  const updated = await prisma.order.update({
    where: { id },
    data: {
      status,
      shippedAt:
        status === "SHIPPED" && !order.shippedAt ? now : order.shippedAt,
      deliveredAt:
        status === "DELIVERED" && !order.deliveredAt ? now : order.deliveredAt,
    },
    include: {
      items: true,
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
    },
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

