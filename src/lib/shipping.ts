import { prisma } from "./db";

export interface ShippingMethodOption {
  id: string;
  label: string;
  feePesewas: number;
  freeAbovePesewas: number | null;
  active: boolean;
}

export const DEFAULT_SHIPPING_METHODS: ShippingMethodOption[] = [
  {
    id: "standard",
    label: "Standard",
    feePesewas: 0,
    freeAbovePesewas: null,
    active: true,
  },
];

export function computeShippingFeeForMethod(
  method: ShippingMethodOption,
  subtotalPesewas: number
): number {
  if (
    method.freeAbovePesewas !== null &&
    subtotalPesewas >= method.freeAbovePesewas
  ) {
    return 0;
  }
  return Math.max(0, method.feePesewas);
}

export async function getActiveShippingMethods(): Promise<ShippingMethodOption[]> {
  try {
    const setting = await prisma.storeSetting.findUnique({
      where: { key: "shipping_methods" },
    });
    if (setting?.value) {
      const parsed = JSON.parse(setting.value) as ShippingMethodOption[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        const active = parsed.filter((m) => m.active !== false);
        if (active.length > 0) return active;
      }
    }

    const feeSetting = await prisma.storeSetting.findUnique({
      where: { key: "delivery_fee_pesewas" },
    });
    if (feeSetting?.value) {
      const fee = Math.max(0, Math.round(Number(feeSetting.value) || 0));
      return [
        {
          id: "standard",
          label: "Standard",
          feePesewas: fee,
          freeAbovePesewas: null,
          active: true,
        },
      ];
    }
  } catch {
    // Fallback to default
  }

  return DEFAULT_SHIPPING_METHODS;
}
