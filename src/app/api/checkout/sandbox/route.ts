import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { jsonError } from "@/lib/api-response";
import {
  getPaystackSecretKey,
  isLocalPaystackSimulatorMode,
} from "@/lib/paystack";
import { POST as paystackWebhookPost } from "@/app/api/webhooks/paystack/route";

/**
 * Strictly local-dev sandbox endpoint so developers can simulate Paystack Card & MoMo
 * webhook approvals or declines without external credentials. Disabled in production.
 */
export async function POST(request: NextRequest) {
  if (!isLocalPaystackSimulatorMode()) {
    return jsonError("NOT_FOUND", "Sandbox simulator is disabled.", 404);
  }

  const body = await request.json().catch(() => null);
  const reference = body?.reference as string | undefined;
  const action = body?.action as "approve" | "decline" | undefined;

  if (!reference || (action !== "approve" && action !== "decline")) {
    return jsonError("VALIDATION_ERROR", "Missing reference or action.", 400);
  }

  const payment = await prisma.payment.findUnique({
    where: { reference },
    include: { order: true },
  });

  if (!payment) {
    return jsonError("NOT_FOUND", "Payment reference not found.", 404);
  }

  const eventPayload = {
    event: action === "approve" ? "charge.success" : "charge.failed",
    data: {
      id: `sim_evt_${Date.now()}`,
      reference: payment.reference,
      status: action === "approve" ? "success" : "failed",
      amount: payment.amountPesewas,
      currency: "GHS",
      channel: payment.channel ?? "mobile_money",
      gateway_response:
        action === "approve"
          ? "Simulated Test Approval"
          : "Simulated Insufficient Balance / Declined",
      paid_at: new Date().toISOString(),
    },
  };

  const rawPayload = JSON.stringify(eventPayload);
  const signature = crypto
    .createHmac("sha512", getPaystackSecretKey())
    .update(rawPayload, "utf8")
    .digest("hex");

  const simulatedWebhookReq = new NextRequest(
    new URL("/api/webhooks/paystack", request.url),
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-paystack-signature": signature,
      },
      body: rawPayload,
    }
  );

  const webhookRes = await paystackWebhookPost(simulatedWebhookReq);
  if (!webhookRes.ok) {
    return jsonError("SIMULATOR_ERROR", "Simulated webhook failed.", 500);
  }

  return NextResponse.json({
    ok: true,
    orderNumber: payment.order.orderNumber,
    reference: payment.reference,
    simulatedOutcome: action,
  });
}

