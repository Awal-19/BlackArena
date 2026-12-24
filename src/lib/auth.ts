import bcrypt from "bcryptjs";
import crypto from "crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import {
  ADMIN_COOKIE_MAX_AGE,
  ADMIN_COOKIE_NAME,
  signAdminSessionToken,
  verifyAdminSessionToken,
} from "./auth-edge";

export {
  ADMIN_COOKIE_MAX_AGE,
  ADMIN_COOKIE_NAME,
  signAdminSessionToken,
  verifyAdminSessionToken,
};

export async function verifyAdminCredentials(
  email: string,
  password: string
): Promise<boolean> {
  const expectedEmail = (process.env.ADMIN_EMAIL ?? "")
    .trim()
    .replace(/^["']|["']$/g, "")
    .toLowerCase();
  const rawHash = (process.env.ADMIN_PASSWORD_HASH ?? "")
    .trim()
    .replace(/^["']|["']$/g, "");

  let passwordHash = rawHash;
  if (passwordHash && !passwordHash.startsWith("$2")) {
    const decoded = Buffer.from(passwordHash, "base64").toString("utf8").trim();
    if (/^\$2[aby]\$\d{2}\$.{53}$/.test(decoded)) {
      passwordHash = decoded;
    }
  }

  const validBcryptFormat = /^\$2[aby]\$\d{2}\$.{53}$/.test(passwordHash);

  if (!expectedEmail || !passwordHash || !validBcryptFormat) {
    console.warn("[admin-auth] Invalid or missing admin env configuration", {
      hasAdminEmail: Boolean(expectedEmail),
      hasPasswordHash: Boolean(passwordHash),
      validBcryptFormat,
      hashLength: passwordHash.length,
    });
    return false;
  }

  const inputEmail = email.trim().toLowerCase();
  const emailMatch =
    inputEmail.length === expectedEmail.length &&
    crypto.timingSafeEqual(
      Buffer.from(inputEmail, "utf8"),
      Buffer.from(expectedEmail, "utf8")
    );

  const passwordMatch = await bcrypt
    .compare(password, passwordHash)
    .catch(() => false);

  if (!emailMatch || !passwordMatch) {
    console.warn("[admin-auth] Admin login rejected", {
      emailMatch,
      passwordMatch,
      validBcryptFormat,
    });
  }

  return emailMatch && passwordMatch;
}

export async function getAdminSessionFromRequest(
  request: NextRequest
): Promise<{ email: string } | null> {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}

export async function getAdminSessionFromCookies(): Promise<{
  email: string;
} | null> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}
