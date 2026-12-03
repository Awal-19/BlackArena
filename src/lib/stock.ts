import { aggregateCartItems, type CartLineInput } from "./pricing";

export interface VariantStockRecord {
  id: string;
  sku: string;
  size: string;
  design: string;
  pricePesewas: number;
  stock: number | null;
  isActive: boolean;
  product: {
    id: string;
    name: string;
    slug: string;
    isArchived: boolean;
  };
}

export interface UnavailableStockIssue {
  variantId: string;
  productName: string;
  size: string;
  design: string;
  requestedQuantity: number;
  availableStock: number;
  reason: "OUT_OF_STOCK" | "INSUFFICIENT_STOCK" | "UNAVAILABLE";
}

/**
 * Evaluates requested cart quantities against authoritative server variant records.
 * Aggregates duplicate variantIds first so stock limits can never be bypassed.
 */
export function validateStockAvailability(
  rawItems: CartLineInput[],
  dbVariants: VariantStockRecord[]
): {
  valid: boolean;
  aggregatedItems: CartLineInput[];
  issues: UnavailableStockIssue[];
} {
  const aggregatedItems = aggregateCartItems(rawItems);
  const variantMap = new Map(dbVariants.map((v) => [v.id, v]));
  const issues: UnavailableStockIssue[] = [];

  for (const item of aggregatedItems) {
    const variant = variantMap.get(item.variantId);
    if (!variant || !variant.isActive || variant.product.isArchived) {
      issues.push({
        variantId: item.variantId,
        productName: variant?.product.name ?? "Unknown Item",
        size: variant?.size ?? "-",
        design: variant?.design ?? "-",
        requestedQuantity: item.quantity,
        availableStock: 0,
        reason: "UNAVAILABLE",
      });
      continue;
    }

    // stock === null means unlimited stock until the owner enters numbers
    if (variant.stock === null) {
      continue;
    }

    if (variant.stock <= 0) {
      issues.push({
        variantId: variant.id,
        productName: variant.product.name,
        size: variant.size,
        design: variant.design,
        requestedQuantity: item.quantity,
        availableStock: 0,
        reason: "OUT_OF_STOCK",
      });
      continue;
    }

    if (item.quantity > variant.stock) {
      issues.push({
        variantId: variant.id,
        productName: variant.product.name,
        size: variant.size,
        design: variant.design,
        requestedQuantity: item.quantity,
        availableStock: variant.stock,
        reason: "INSUFFICIENT_STOCK",
      });
    }
  }

  return {
    valid: issues.length === 0,
    aggregatedItems,
    issues,
  };
}

export function computeTotalStock(
  variants: Array<{ stock: number | null; isActive?: boolean }>
): number | null {
  const active = variants.filter((v) => v.isActive !== false);
  if (active.length === 0) return 0;
  if (active.some((v) => v.stock === null)) return null;
  return active.reduce((sum, v) => sum + (v.stock ?? 0), 0);
}

export function isProductSoldOut(
  variants: Array<{ stock: number | null; isActive?: boolean }>
): boolean {
  const active = variants.filter((v) => v.isActive !== false);
  if (active.length === 0) return true;
  if (active.some((v) => v.stock === null)) return false;
  return active.every((v) => (v.stock ?? 0) <= 0);
}
