import { NextRequest, NextResponse } from "next/server";
import {
  isLocalPaystackSimulatorMode,
  verifyPaystackSignature,
  verifyPaystackTransaction,
} from "@/lib/paystack";
import {
  confirmOrderPayment,
  recordNonSuccessPayment,
} from "@/lib/order-service";
import { jsonError } from "@/lib/api-response";

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature");

  // 1. Cryptographic HMAC-SHA512 webhook signature verification
  if (!verifyPaystackSignature(rawBody, signature)) {
    return jsonError("INVALID_SIGNATURE", "Invalid Paystack webhook signature.", 401);
  }

  let payload: {
    event?: string;
    data?: {
      id?: string | number;
      reference?: string;
      status?: string;
      amount?: number;
      currency?: string;
      channel?: string;
      gateway_response?: string;
      paid_at?: string;
    };
  };

  try {
    payload = JSON.parse(rawBody);
  } catch {
    return jsonError("INVALID_JSON", "Invalid webhook JSON body.", 400);
  }

  const eventType = payload.event ?? "";
  const reference = payload.data?.reference;

  if (!reference || typeof reference !== "string") {
    return NextResponse.json({ received: true, ignored: true });
  }

  try {
    if (eventType === "charge.success") {
      // 2. Server-to-server verification with Paystack API (or verified simulator payload in local dev)
      const verified = isLocalPaystackSimulatorMode()
        ? {
            reference,
            status: "success" as const,
            amount: Number(payload.data?.amount ?? 0),
            currency: String(payload.data?.currency ?? "GHS").toUpperCase(),
            channel: payload.data?.channel,
            gatewayResponse: payload.data?.gateway_response ?? "Simulated Approval",
            paidAt: payload.data?.paid_at ?? new Date().toISOString(),
          }
        : await verifyPaystackTransaction(reference);

      // 3. Idempotent order transition + atomic stock reduction
      await confirmOrderPayment({
        reference,
        verified,
        webhookEventId: payload.data?.id ? String(payload.data.id) : null,
        rawWebhookPayload: payload,
      });
    } else if (eventType === "charge.failed") {
      await recordNonSuccessPayment(reference, {
        status: "failed",
        channel: payload.data?.channel,
        gatewayResponse: payload.data?.gateway_response ?? "Charge failed",
      });
    }
  } catch (err) {
    console.error("[Paystack Webhook Processing Error]:", err);
    return jsonError(
      "WEBHOOK_PROCESSING_ERROR",
      "Temporary webhook processing failure.",
      500
    );
  }

  return NextResponse.json({ received: true });
}

