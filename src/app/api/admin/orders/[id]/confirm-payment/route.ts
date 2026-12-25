import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminSessionFromRequest } from "@/lib/auth";
import { confirmPaymentSchema } from "@/lib/validations";
import { jsonError, zodValidationError } from "@/lib/api-response";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSessionFromRequest(request);
  if (!session) {
    return jsonError("UNAUTHORIZED", "Admin authentication required.", 401);
  }

  const ip = getClientIp(request);
  const rl = checkRateLimit({
    key: `admin-confirm-pay:${ip}`,
    limit: 60,
    windowMs: 15 * 60_000,
  });
  if (!rl.allowed) {
    return jsonError("RATE_LIMITED", "Too many requests. Please wait.", 429);
  }

  const { id } = await context.params;
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) {
    return jsonError("NOT_FOUND", "Order not found.", 404);
  }

  if (order.status === "CANCELLED" || order.status === "EXPIRED") {
    return jsonError(
      "INVALID_ORDER_STATE",
      "Cannot confirm payment for a cancelled or expired order.",
      400
    );
  }

  if (order.paymentStatus === "PAID" && order.paidAt) {
    return jsonError(
      "ALREADY_PAID",
      "Payment for this order has already been verified.",
      409
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = confirmPaymentSchema.safeParse(body);
  if (!parsed.success) {
    return zodValidationError(parsed.error);
  }

  const { momoReference, paymentNotes, momoNetwork } = parsed.data;
  const now = new Date();
  const paymentRecordRef = `${order.orderNumber}:${momoReference}`.slice(0, 100);

  const updated = await prisma.$transaction(async (tx) => {
    const nextOrder = await tx.order.update({
      where: { id },
      data: {
        status: "PAID",
        paymentStatus: "PAID",
        paidAt: now,
        paymentConfirmedBy: session.email,
        paymentReference: momoReference,
        paymentNotes: paymentNotes || null,
        momoNetwork: momoNetwork ?? order.momoNetwork,
      },
      include: {
        items: true,
        payments: { orderBy: { createdAt: "desc" }, take: 5 },
        auditLogs: { orderBy: { createdAt: "desc" }, take: 15 },
      },
    });

    await tx.payment.upsert({
      where: { reference: paymentRecordRef },
      update: {
        status: "SUCCESS",
        verifiedAt: now,
        momoProvider: momoNetwork ?? order.momoNetwork ?? "MOMO",
        gatewayResponse: paymentNotes || "Manual Mobile Money confirmation",
      },
      create: {
        orderId: id,
        provider: "MANUAL_MOMO",
        reference: paymentRecordRef,
        channel: "MOMO",
        momoProvider: momoNetwork ?? order.momoNetwork ?? "MOMO",
        amountPesewas: order.totalPesewas,
        currency: "GHS",
        status: "SUCCESS",
        gatewayResponse: paymentNotes || "Manual Mobile Money confirmation",
        verifiedAt: now,
      },
    });

    await tx.paymentAuditLog.create({
      data: {
        orderId: id,
        previousStatus: order.status,
        newStatus: "PAID",
        paymentStatus: "PAID",
        momoReference,
        notes: paymentNotes || "Mobile Money payment verified by administrator.",
        amountPesewas: order.totalPesewas,
        actorEmail: session.email,
      },
    });

    return nextOrder;
  });

  return NextResponse.json({ data: updated });
}
