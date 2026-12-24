import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminSessionFromRequest } from "@/lib/auth";
import { jsonError } from "@/lib/api-response";
import { getActiveShippingMethods } from "@/lib/shipping";

export async function GET(request: NextRequest) {
  const session = await getAdminSessionFromRequest(request);
  if (!session) {
    return jsonError("UNAUTHORIZED", "Admin authentication required.", 401);
  }

  const methods = await getActiveShippingMethods();
  return NextResponse.json({ data: { shippingMethods: methods } });
}

export async function PATCH(request: NextRequest) {
  const session = await getAdminSessionFromRequest(request);
  if (!session) {
    return jsonError("UNAUTHORIZED", "Admin authentication required.", 401);
  }

  const body = await request.json().catch(() => null);
  if (Array.isArray(body?.shippingMethods)) {
    await prisma.storeSetting.upsert({
      where: { key: "shipping_methods" },
      update: { value: JSON.stringify(body.shippingMethods) },
      create: {
        key: "shipping_methods",
        value: JSON.stringify(body.shippingMethods),
      },
    });
  }

  const methods = await getActiveShippingMethods();
  return NextResponse.json({ data: { shippingMethods: methods } });
}
