import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAdminSessionFromRequest } from "@/lib/auth";
import { jsonError, zodValidationError } from "@/lib/api-response";
import { getActiveShippingMethods } from "@/lib/shipping";

const shippingMethodSchema = z.object({
  id: z.string().trim().min(1).max(40),
  label: z.string().trim().min(1).max(100),
  description: z.string().trim().max(300).optional().default(""),
  feePesewas: z.number().int().min(0).max(1_000_000),
  enabled: z.boolean().default(true),
});

const patchSettingsSchema = z.object({
  shippingMethods: z.array(shippingMethodSchema).max(20).optional(),
});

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
  const parsed = patchSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return zodValidationError(parsed.error);
  }

  if (parsed.data.shippingMethods) {
    await prisma.storeSetting.upsert({
      where: { key: "shipping_methods" },
      update: { value: JSON.stringify(parsed.data.shippingMethods) },
      create: {
        key: "shipping_methods",
        value: JSON.stringify(parsed.data.shippingMethods),
      },
    });
  }

  const methods = await getActiveShippingMethods();
  return NextResponse.json({ data: { shippingMethods: methods } });
}
