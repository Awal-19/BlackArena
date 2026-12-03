import { NextRequest, NextResponse } from "next/server";
import { validateDiscountCode } from "@/lib/discount";
import { jsonError } from "@/lib/api-response";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit({
    key: `discount-validate:${ip}`,
    limit: 20,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return jsonError("RATE_LIMITED", "Too many requests. Please wait.", 429);
  }

  const body = await request.json().catch(() => null);
  const code = typeof body?.code === "string" ? body.code : "";
  const subtotalPesewas =
    typeof body?.subtotalPesewas === "number" &&
    Number.isFinite(body.subtotalPesewas)
      ? Math.max(0, Math.round(body.subtotalPesewas))
      : 0;

  const result = await validateDiscountCode(code, subtotalPesewas);
  if (!result.valid) {
    return jsonError("INVALID_DISCOUNT", result.message, 400);
  }

  return NextResponse.json({ data: result });
}
