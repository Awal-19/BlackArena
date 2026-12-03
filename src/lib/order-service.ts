import crypto from "crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import type { PaystackVerifiedTransaction } from "./paystack";
import { sendOrderConfirmationNotifications } from "./notifications";

const SAFE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

export function generateOrderNumber(now: Date = new Date()): string {
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(now.getUTCDate()).padStart(2, "0");
  const bytes = crypto.randomBytes(5);
  let suffix = "";
  for (let i = 0; i < 5; i++) {
    suffix += SAFE_ALPHABET[bytes[i] % SAFE_ALPHABET.length];
  }
  return `BA-${yyyy}${mm}${dd}-${suffix}`;
}

export function generatePaymentReference(): string {
  return `pay_ba_${Date.now().toString(36)}_${crypto.randomBytes(6).toString("hex")}`;
}

/**
 * Strips any sensitive or unexpected nested keys before saving Paystack webhook metadata.
 * Paystack never transmits raw PAN/CVV/MoMo PINs, and we enforce an explicit allowlist.
 */
function sanitizeGatewayPayload(payload: unknown): Prisma.InputJsonValue | undefined {
  if (!payload || typeof payload !== "object") return undefined;
  const obj = payload as Record<string, unknown>;
  const data =
    obj.data && typeof obj.data === "object"
      ? (obj.data as Record<string, unknown>)
      : {};

  return {
    event: typeof obj.event === "string" ? obj.event : "verify",
    reference: typeof data.reference === "string" ? data.reference : null,
    status: typeof data.status === "string" ? data.status : null,
    channel: typeof data.channel === "string" ? data.channel : null,
    currency: typeof data.currency === "string" ? data.currency : null,
    amount: typeof data.amount === "number" ? data.amount : null,
    gatewayResponse:
      typeof data.gateway_response === "string" ? data.gateway_response : null,
    paidAt: typeof data.paid_at === "string" ? data.paid_at : null,
  };
}

export interface ConfirmPaymentResult {
  outcome:
    | "CONFIRMED_NOW"
    | "ALREADY_PROCESSED"
    | "PAYMENT_NOT_SUCCESSFUL"
    | "AMOUNT_OR_CURRENCY_MISMATCH"
    | "NOT_FOUND";
  orderNumber?: string;
}

/**
 * Idempotent, atomic order confirmation & stock reduction routine.
 * Shared by both POST /api/webhooks/paystack and GET /api/orders/[orderNumber] fallback verify.
 */
export async function confirmOrderPayment(params: {
  reference: string;
  verified: PaystackVerifiedTransaction;
  webhookEventId?: string | null;
  rawWebhookPayload?: unknown;
}): Promise<ConfirmPaymentResult> {
  const { reference, verified, webhookEventId, rawWebhookPayload } = params;

  if (verified.status !== "success") {
    await recordNonSuccessPayment(reference, verified);
    return { outcome: "PAYMENT_NOT_SUCCESSFUL" };
  }

  let notifyPayload: Parameters<typeof sendOrderConfirmationNotifications>[0] | null =
    null;
  let confirmedOrderId: string | null = null;

  const txResult = await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { reference },
      include: {
        order: {
          include: { items: true },
        },
      },
    });

    if (!payment) {
      return { outcome: "NOT_FOUND" as const };
    }

    const { order } = payment;

    // 1. Verify currency and exact pesewa total BEFORE any state mutation
    if (
      verified.currency.toUpperCase() !== "GHS" ||
      verified.amount !== order.totalPesewas
    ) {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          gatewayResponse: `SECURITY_MISMATCH: expected GHS ${order.totalPesewas}, got ${verified.currency} ${verified.amount}`,
        },
      });
      return {
        outcome: "AMOUNT_OR_CURRENCY_MISMATCH" as const,
        orderNumber: order.orderNumber,
      };
    }

    // 2. Atomic idempotency claim: only the FIRST caller that flips Payment from != SUCCESS to SUCCESS
    //    is allowed to decrement inventory! Concurrent duplicate webhooks get claim.count === 0.
    const claim = await tx.payment.updateMany({
      where: {
        id: payment.id,
        status: { not: "SUCCESS" },
      },
      data: {
        status: "SUCCESS",
        channel: verified.channel ?? payment.channel,
        gatewayResponse: verified.gatewayResponse ?? "Approved",
        webhookEventId: webhookEventId ?? payment.webhookEventId,
        rawWebhookPayload: sanitizeGatewayPayload(rawWebhookPayload),
        verifiedAt: new Date(),
      },
    });

    if (claim.count === 0) {
      return {
        outcome: "ALREADY_PROCESSED" as const,
        orderNumber: order.orderNumber,
      };
    }

    // Also guard if another Payment record on the same Order already paid it
    const orderClaim = await tx.order.updateMany({
      where: {
        id: order.id,
        status: "PENDING",
      },
      data: {
        status: "PAID",
        paidAt: verified.paidAt ? new Date(verified.paidAt) : new Date(),
      },
    });

    if (orderClaim.count === 0) {
      return {
        outcome: "ALREADY_PROCESSED" as const,
        orderNumber: order.orderNumber,
      };
    }

    if (order.discountCode) {
      await tx.discountCode.updateMany({
        where: { code: order.discountCode },
        data: { usedCount: { increment: 1 } },
      });
    }

    // 3. Decrement stock atomically per OrderItem (skip when stock is null / unlimited)
    const stockConflicts: string[] = [];
    for (const item of order.items) {
      const currentVariant = await tx.productVariant.findUnique({
        where: { id: item.variantId },
        select: { stock: true },
      });

      if (!currentVariant || currentVariant.stock === null) {
        continue;
      }

      const updated = await tx.productVariant.updateMany({
        where: {
          id: item.variantId,
          stock: { gte: item.quantity },
        },
        data: {
          stock: { decrement: item.quantity },
        },
      });

      if (updated.count === 0) {
        // Simultaneous last-item payment edge case: floor stock to 0 and flag for owner attention
        await tx.productVariant.updateMany({
          where: { id: item.variantId, stock: { not: null } },
          data: { stock: 0 },
        });
        stockConflicts.push(
          `${item.skuSnapshot} (needed ${item.quantity})`
        );
      }
    }

    if (stockConflicts.length > 0) {
      await tx.order.update({
        where: { id: order.id },
        data: {
          stockNote: `STOCK_CONFLICT: Concurrent depletion on ${stockConflicts.join(", ")}. Review fulfillment/restock.`,
        },
      });
    }

    confirmedOrderId = order.id;
    notifyPayload = {
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      customerEmail: order.customerEmail,
      deliveryAddress: order.deliveryAddress,
      deliveryCity: order.deliveryCity,
      deliveryRegion: order.deliveryRegion,
      subtotalPesewas: order.subtotalPesewas,
      deliveryFeePesewas: order.deliveryFeePesewas,
      totalPesewas: order.totalPesewas,
      items: order.items,
    };

    return {
      outcome: "CONFIRMED_NOW" as const,
      orderNumber: order.orderNumber,
    };
  });

  // 4. Send SMS + Email outside the DB lock (once only)
  if (txResult.outcome === "CONFIRMED_NOW" && notifyPayload && confirmedOrderId) {
    await sendOrderConfirmationNotifications(notifyPayload);
    await prisma.order
      .update({
        where: { id: confirmedOrderId },
        data: { confirmationSentAt: new Date() },
      })
      .catch(() => null);
  }

  return txResult;
}

export async function recordNonSuccessPayment(
  reference: string,
  verified: Pick<PaystackVerifiedTransaction, "status" | "gatewayResponse" | "channel">
): Promise<void> {
  if (verified.status !== "failed" && verified.status !== "abandoned") {
    return;
  }

  await prisma.payment.updateMany({
    where: {
      reference,
      status: "INITIALIZED",
    },
    data: {
      status: verified.status === "failed" ? "FAILED" : "ABANDONED",
      channel: verified.channel,
      gatewayResponse: verified.gatewayResponse ?? verified.status,
    },
  });
}
