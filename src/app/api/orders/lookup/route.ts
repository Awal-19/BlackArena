import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { jsonError } from "@/lib/api-response";
import { normalizeGhanaPhone } from "@/lib/phone";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit({
    key: `order-lookup:${ip}`,
    limit: 15,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return jsonError(
      "RATE_LIMITED",
      "Too many lookup requests. Please wait a moment.",
      429
    );
  }

  const orderNumber = (
    request.nextUrl.searchParams.get("orderNumber") ?? ""
  ).trim();
  const phoneRaw = (request.nextUrl.searchParams.get("phone") ?? "").trim();

  if (!orderNumber || !phoneRaw) {
    return jsonError(
      "INVALID_INPUT",
      "Order number and phone number are required.",
      400
    );
  }

  let normalisedPhone: string;
  try {
    normalisedPhone = normalizeGhanaPhone(phoneRaw);
  } catch {
    return jsonError("INVALID_PHONE", "Enter a valid Ghana phone number.", 400);
  }

  const order = await prisma.order.findFirst({
    where: {
      orderNumber,
      customerPhone: normalisedPhone,
    },
    include: { items: true },
  });

  if (!order) {
    return jsonError(
      "NOT_FOUND",
      "No matching order found for that order number and phone.",
      404
    );
  }

  return NextResponse.json(
    {
      data: {
        orderNumber: order.orderNumber,
        status: order.status,
        customerName: order.customerName,
        deliveryCity: order.deliveryCity,
        deliveryRegion: order.deliveryRegion,
        subtotalPesewas: order.subtotalPesewas,
        deliveryFeePesewas: order.deliveryFeePesewas,
        totalPesewas: order.totalPesewas,
        createdAt: order.createdAt,
        items: order.items,
      },
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
