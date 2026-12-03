import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { jsonError } from "@/lib/api-response";
import { maskGhanaPhone } from "@/lib/phone";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  isLocalPaystackSimulatorMode,
  verifyPaystackTransaction,
} from "@/lib/paystack";
import { confirmOrderPayment } from "@/lib/order-service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const ip = getClientIp(request);
  const rl = checkRateLimit({
    key: `order-status:${ip}`,
    limit: 30,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return jsonError(
      "RATE_LIMITED",
      "Too many order status requests. Please wait a moment.",
      429
    );
  }

  const { orderNumber } = await context.params;
  const referenceParam =
    request.nextUrl.searchParams.get("reference") ??
    request.nextUrl.searchParams.get("trxref");

  let order = await prisma.order.findUnique({
    where: { orderNumber },
    include: {
      items: true,
      payments: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!order) {
    return jsonError("NOT_FOUND", "Order not found.", 404);
  }

  // Fallback server-to-server verification if buyer redirected from Paystack before webhook arrived
  if (
    order.status === "PENDING" &&
    referenceParam &&
    !isLocalPaystackSimulatorMode()
  ) {
    const matchedPayment = order.payments.find(
      (p) => p.reference === referenceParam
    );
    if (matchedPayment) {
      try {
        const verified = await verifyPaystackTransaction(referenceParam);
        await confirmOrderPayment({
          reference: referenceParam,
          verified,
        });
        const refreshed = await prisma.order.findUnique({
          where: { orderNumber },
          include: {
            items: true,
            payments: { orderBy: { createdAt: "desc" } },
          },
        });
        if (refreshed) {
          order = refreshed;
        }
      } catch {
        // Leave order in PENDING state if Paystack verify call temporarily times out
      }
    }
  }

  const latestPayment = order.payments[0] ?? null;

  return NextResponse.json(
    {
      data: {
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
        paidAt: order.paidAt,
        shippedAt: order.shippedAt,
        deliveredAt: order.deliveredAt,
        createdAt: order.createdAt,
        items: order.items.map((item) => ({
          id: item.id,
          productName: item.productNameSnapshot,
          size: item.variantSizeSnapshot,
          design: item.variantDesignSnapshot,
          quantity: item.quantity,
          unitPricePesewas: item.unitPricePesewas,
          lineTotalPesewas: item.lineTotalPesewas,
        })),
      },
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}

