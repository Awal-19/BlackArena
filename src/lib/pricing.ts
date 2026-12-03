import {
  GHANA_REGIONS,
  type GhanaRegionKey,
  GREATER_ACCRA_DELIVERY_PESEWAS,
  MAX_QTY_PER_ITEM,
  REGIONAL_DELIVERY_PESEWAS,
} from "./constants";

export interface CartLineInput {
  variantId: string;
  quantity: number;
}

export interface ComputedOrderLine {
  variantId: string;
  quantity: number;
  unitPricePesewas: number;
  lineTotalPesewas: number;
}

export interface ComputedOrderTotals {
  lines: ComputedOrderLine[];
  subtotalPesewas: number;
  deliveryFeePesewas: number;
  totalPesewas: number;
}

const VALID_REGION_SET = new Set<string>(GHANA_REGIONS.map((r) => r.code));

export function getDeliveryFeePesewas(region: string): number {
  if (!VALID_REGION_SET.has(region)) {
    throw new Error(`Invalid Ghana delivery region: ${region}`);
  }
  return region === "GREATER_ACCRA"
    ? GREATER_ACCRA_DELIVERY_PESEWAS
    : REGIONAL_DELIVERY_PESEWAS;
}

export function getRegionLabel(region: string): string {
  return GHANA_REGIONS.find((r) => r.code === region)?.label ?? region;
}

/**
 * Aggregates duplicate variantId entries in an array of cart inputs
 * so duplicate lines cannot bypass per-item quantity limits or stock checks.
 */
export function aggregateCartItems(items: CartLineInput[]): CartLineInput[] {
  const map = new Map<string, number>();
  for (const item of items) {
    if (!item.variantId || typeof item.variantId !== "string") {
      throw new Error("Invalid variant ID.");
    }
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new Error("Item quantity must be a positive whole number.");
    }
    const nextQty = (map.get(item.variantId) ?? 0) + item.quantity;
    if (nextQty > MAX_QTY_PER_ITEM) {
      throw new Error(
        `Maximum quantity allowed per variant is ${MAX_QTY_PER_ITEM}.`
      );
    }
    map.set(item.variantId, nextQty);
  }
  return Array.from(map.entries()).map(([variantId, quantity]) => ({
    variantId,
    quantity,
  }));
}

/**
 * Pure server-authoritative pricing computation in integer pesewas.
 * Any client-supplied price fields are completely ignored.
 */
export function calculateOrderTotals(
  rawItems: CartLineInput[],
  serverVariantPriceMap: ReadonlyMap<string, number>,
  region: GhanaRegionKey | string,
  deliveryFeeOverridePesewas?: number
): ComputedOrderTotals {
  if (!rawItems || rawItems.length === 0) {
    throw new Error("Cart cannot be empty.");
  }

  const aggregated = aggregateCartItems(rawItems);
  const deliveryFeePesewas =
    deliveryFeeOverridePesewas !== undefined
      ? deliveryFeeOverridePesewas
      : getDeliveryFeePesewas(region);

  let subtotalPesewas = 0;
  const lines: ComputedOrderLine[] = [];

  for (const item of aggregated) {
    const unitPricePesewas = serverVariantPriceMap.get(item.variantId);
    if (
      unitPricePesewas === undefined ||
      !Number.isInteger(unitPricePesewas) ||
      unitPricePesewas <= 0
    ) {
      throw new Error(`Unknown or invalid server price for variant ${item.variantId}.`);
    }

    const lineTotalPesewas = unitPricePesewas * item.quantity;
    subtotalPesewas += lineTotalPesewas;
    lines.push({
      variantId: item.variantId,
      quantity: item.quantity,
      unitPricePesewas,
      lineTotalPesewas,
    });
  }

  return {
    lines,
    subtotalPesewas,
    deliveryFeePesewas,
    totalPesewas: subtotalPesewas + deliveryFeePesewas,
  };
}

/**
 * Formats integer pesewas to deterministic GH₵ display string (e.g. 25000 -> "GH₵250", 25050 -> "GH₵250.50").
 */
export function formatGhs(pesewas: number): string {
  const sign = pesewas < 0 ? "-" : "";
  const abs = Math.abs(Math.round(pesewas));
  const wholePesewas = abs % 100;
  const fixed = (abs / 100).toFixed(2);
  const [whole, decimals] = fixed.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return wholePesewas === 0
    ? `${sign}GH₵${grouped}`
    : `${sign}GH₵${grouped}.${decimals}`;
}

export function ghsToPesewas(ghsAmount: number): number {
  if (!Number.isFinite(ghsAmount) || ghsAmount < 0) {
    throw new Error("Invalid GHS amount.");
  }
  return Math.round(ghsAmount * 100);
}
