/**
 * Valid Ghana mobile operator prefixes (MTN, Telecel, AT, Glo/legacy):
 * 20, 23, 24, 25, 26, 27, 28, 50, 53, 54, 55, 56, 57, 59
 */
const GHANA_PHONE_CLEAN_REGEX =
  /^(?:\+?233|0)(20|23|24|25|26|27|28|50|53|54|55|56|57|59)(\d{7})$/;

function stripFormatting(raw: string): string {
  return raw.replace(/[\s\-().]/g, "").trim();
}

export function isValidGhanaPhone(raw: string): boolean {
  if (!raw || typeof raw !== "string") return false;
  return GHANA_PHONE_CLEAN_REGEX.test(stripFormatting(raw));
}

/**
 * Normalizes any valid Ghana mobile number to E.164 format (+233XXXXXXXXX).
 */
export function normalizeGhanaPhone(raw: string): string {
  const cleaned = stripFormatting(raw);
  const match = cleaned.match(GHANA_PHONE_CLEAN_REGEX);
  if (!match) {
    throw new Error("Invalid Ghana mobile phone number.");
  }
  return `+233${match[1]}${match[2]}`;
}

/**
 * Converts a valid Ghana phone number into local 10-digit format (0XXXXXXXXX).
 */
export function toLocalGhanaPhone(raw: string): string {
  const cleaned = stripFormatting(raw);
  const match = cleaned.match(GHANA_PHONE_CLEAN_REGEX);
  if (!match) {
    throw new Error("Invalid Ghana mobile phone number.");
  }
  return `0${match[1]}${match[2]}`;
}

export function maskGhanaPhone(phone: string): string {
  try {
    const normalized = normalizeGhanaPhone(phone);
    // +233244123456 -> +23324***3456
    return `${normalized.slice(0, 6)}***${normalized.slice(-4)}`;
  } catch {
    return "***";
  }
}

/**
 * Paystack requires a valid email address when initializing any transaction,
 * even though email is optional for BlackArena guest buyers.
 * If the buyer leaves email blank, synthesize a deterministic technical address
 * while keeping Order.customerEmail = null in our database.
 */
export function synthesizePaystackEmail(
  customerPhone: string,
  customerEmail?: string | null
): string {
  const trimmed = customerEmail?.trim().toLowerCase();
  if (trimmed && trimmed.length > 0) {
    return trimmed;
  }
  const digits = normalizeGhanaPhone(customerPhone).replace(/\D/g, "");
  return `no-reply+${digits}@orders.blackarena.gh`;
}

