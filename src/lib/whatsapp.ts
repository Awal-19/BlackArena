export const WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_BRAND_WHATSAPP || "233203147215";

export const WHATSAPP_GENERAL_MESSAGE =
  "Hello Black Arena, I have a question.";

export function formatWhatsAppGhs(pesewas: number): string {
  const cedis = pesewas / 100;
  const formatted = Number.isInteger(cedis)
    ? cedis.toLocaleString("en-GH")
    : cedis.toLocaleString("en-GH", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
  return `GH₵${formatted}`;
}

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export interface WhatsAppOrderItemInput {
  productName: string;
  design?: string | null;
  size?: string | null;
  quantity: number;
  unitPricePesewas: number;
}

export function buildProductOrderMessage(item: WhatsAppOrderItemInput): string {
  const colourPart = item.design ? ` (${item.design})` : "";
  const lines = [
    "Hello Black Arena, I would like to order:",
    `- Product: ${item.productName}${colourPart}`,
  ];

  if (item.size && item.size !== "ONE_SIZE") {
    lines.push(`- Size: ${item.size}`);
  }

  lines.push(
    `- Quantity: ${item.quantity}`,
    `- Price: ${formatWhatsAppGhs(item.unitPricePesewas)} each`,
    `- Total: ${formatWhatsAppGhs(item.unitPricePesewas * item.quantity)}`,
    "Please confirm availability and delivery details."
  );

  return lines.join("\n");
}

export function buildCartOrderMessage(items: WhatsAppOrderItemInput[]): string {
  const totalPesewas = items.reduce(
    (sum, item) => sum + item.unitPricePesewas * item.quantity,
    0
  );

  const itemLines = items.map((item, idx) => {
    const colourPart = item.design ? ` (${item.design})` : "";
    const sizePart =
      item.size && item.size !== "ONE_SIZE" ? ` | Size: ${item.size}` : "";
    return `${idx + 1}. ${item.productName}${colourPart}${sizePart} | Qty: ${item.quantity} | ${formatWhatsAppGhs(item.unitPricePesewas)} each (${formatWhatsAppGhs(item.unitPricePesewas * item.quantity)})`;
  });

  return [
    "Hello Black Arena, I would like to order:",
    ...itemLines,
    `Total: ${formatWhatsAppGhs(totalPesewas)}`,
    "Please confirm availability and delivery details.",
  ].join("\n");
}
