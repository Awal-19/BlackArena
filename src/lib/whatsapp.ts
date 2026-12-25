export const WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_BRAND_WHATSAPP || "233544946309";

export const MOMO_MERCHANT_PHONE =
  process.env.NEXT_PUBLIC_MOMO_NUMBER || "0544946309";

export const MOMO_ACCOUNT_NAME =
  process.env.NEXT_PUBLIC_MOMO_NAME || "Black Arena";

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

export interface WhatsAppOrderContext {
  orderNumber?: string;
  customerName?: string;
  customerPhone?: string;
  items: WhatsAppOrderItemInput[];
}

export function buildSavedOrderWhatsAppMessage(
  ctx: WhatsAppOrderContext
): string {
  const totalPesewas = ctx.items.reduce(
    (sum, item) => sum + item.unitPricePesewas * item.quantity,
    0
  );

  const itemLines = ctx.items.map((item, idx) => {
    const colourPart = item.design ? ` (${item.design})` : "";
    const sizePart =
      item.size && item.size !== "ONE_SIZE" ? ` | Size: ${item.size}` : "";
    return `${idx + 1}. ${item.productName}${colourPart}${sizePart} | Qty: ${item.quantity} | ${formatWhatsAppGhs(item.unitPricePesewas)} each (${formatWhatsAppGhs(item.unitPricePesewas * item.quantity)})`;
  });

  const header = ctx.orderNumber
    ? `Hello Black Arena, I would like to confirm my order (${ctx.orderNumber}):`
    : "Hello Black Arena, I would like to order:";

  const lines = [header];
  if (ctx.customerName) {
    lines.push(`Customer: ${ctx.customerName}`);
  }
  if (ctx.customerPhone) {
    lines.push(`Phone: ${ctx.customerPhone}`);
  }
  lines.push(
    ...itemLines,
    `Total: ${formatWhatsAppGhs(totalPesewas)}`,
    "Payment Method: Mobile Money (Awaiting Confirmation)",
    "Please confirm availability and Mobile Money payment details."
  );

  return lines.join("\n");
}

export function buildCartOrderMessage(items: WhatsAppOrderItemInput[]): string {
  return buildSavedOrderWhatsAppMessage({ items });
}
