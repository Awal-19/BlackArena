import { prisma } from "./db";

export interface DiscountRecord {
  id: string;
  code: string;
  type: string; // "PERCENTAGE" | "FIXED"
  value: number;
  startsAt: Date | null;
  endsAt: Date | null;
  usageLimit: number | null;
  usedCount: number;
  active: boolean;
}

export type DiscountValidationResult =
  | {
      valid: true;
      code: string;
      type: "PERCENTAGE" | "FIXED";
      value: number;
      discountPesewas: number;
    }
  | {
      valid: false;
      reason: "NOT_FOUND" | "INACTIVE" | "NOT_STARTED" | "EXPIRED" | "LIMIT_REACHED";
      message: string;
    };

export function evaluateDiscountRecord(
  record: DiscountRecord | null,
  subtotalPesewas: number,
  now: Date = new Date()
): DiscountValidationResult {
  if (!record) {
    return {
      valid: false,
      reason: "NOT_FOUND",
      message: "Invalid discount code.",
    };
  }
  if (!record.active) {
    return {
      valid: false,
      reason: "INACTIVE",
      message: "This discount code is currently inactive.",
    };
  }
  if (record.startsAt && now < record.startsAt) {
    return {
      valid: false,
      reason: "NOT_STARTED",
      message: "This discount code is not active yet.",
    };
  }
  if (record.endsAt && now > record.endsAt) {
    return {
      valid: false,
      reason: "EXPIRED",
      message: "This discount code has expired.",
    };
  }
  if (record.usageLimit !== null && record.usedCount >= record.usageLimit) {
    return {
      valid: false,
      reason: "LIMIT_REACHED",
      message: "This discount code has reached its usage limit.",
    };
  }

  const type = record.type === "PERCENTAGE" ? "PERCENTAGE" : "FIXED";
  const rawDiscount =
    type === "PERCENTAGE"
      ? Math.round((subtotalPesewas * Math.min(100, Math.max(0, record.value))) / 100)
      : Math.max(0, record.value);

  const discountPesewas = Math.min(subtotalPesewas, rawDiscount);

  return {
    valid: true,
    code: record.code,
    type,
    value: record.value,
    discountPesewas,
  };
}

export async function validateDiscountCode(
  rawCode: string,
  subtotalPesewas: number
): Promise<DiscountValidationResult> {
  const normalized = rawCode.trim().toUpperCase();
  if (!normalized) {
    return {
      valid: false,
      reason: "NOT_FOUND",
      message: "Enter a discount code.",
    };
  }

  const record = await prisma.discountCode.findUnique({
    where: { code: normalized },
  });

  return evaluateDiscountRecord(record, subtotalPesewas);
}
