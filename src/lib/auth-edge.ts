import { jwtVerify, SignJWT } from "jose";

export const ADMIN_COOKIE_NAME = "ba_admin_session";
export const ADMIN_COOKIE_MAX_AGE = 60 * 60 * 8; // 8 hours

function getJwtSecretBytes(): Uint8Array {
  const secret = process.env.ADMIN_JWT_SECRET;
  if (!secret || secret.length < 24) {
    throw new Error(
      "ADMIN_JWT_SECRET must be set to at least 24 characters in environment variables."
    );
  }
  return new TextEncoder().encode(secret);
}

export async function signAdminSessionToken(email: string): Promise<string> {
  return new SignJWT({ role: "admin", email: email.toLowerCase() })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${ADMIN_COOKIE_MAX_AGE}s`)
    .sign(getJwtSecretBytes());
}

export async function verifyAdminSessionToken(
  token: string | undefined | null
): Promise<{ email: string } | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getJwtSecretBytes(), {
      algorithms: ["HS256"],
    });
    if (payload.role !== "admin" || typeof payload.email !== "string") {
      return null;
    }
    return { email: payload.email };
  } catch {
    return null;
  }
}

