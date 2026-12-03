import { NextRequest, NextResponse } from "next/server";
import { adminLoginSchema } from "@/lib/validations";
import { jsonError, zodValidationError } from "@/lib/api-response";
import {
  ADMIN_COOKIE_MAX_AGE,
  ADMIN_COOKIE_NAME,
  signAdminSessionToken,
  verifyAdminCredentials,
} from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit({
    key: `admin-login:${ip}`,
    limit: 5,
    windowMs: 15 * 60 * 1000, // 15 minutes
  });

  if (!rl.allowed) {
    return jsonError(
      "RATE_LIMITED",
      `Too many login attempts. Please wait ${Math.ceil(rl.retryAfterSeconds / 60)} minute(s).`,
      429
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = adminLoginSchema.safeParse(body);
  if (!parsed.success) {
    return zodValidationError(parsed.error);
  }

  const isValid = await verifyAdminCredentials(
    parsed.data.email,
    parsed.data.password
  );
  if (!isValid) {
    return jsonError(
      "INVALID_CREDENTIALS",
      "Invalid admin email or password.",
      401
    );
  }

  const token = await signAdminSessionToken(parsed.data.email);
  const response = NextResponse.json({ authenticated: true });

  response.cookies.set({
    name: ADMIN_COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: ADMIN_COOKIE_MAX_AGE,
  });

  return response;
}

