import { formatGhs, getRegionLabel } from "./pricing";

export interface OrderNotificationPayload {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  deliveryAddress: string;
  deliveryCity: string;
  deliveryRegion: string;
  subtotalPesewas: number;
  deliveryFeePesewas: number;
  totalPesewas: number;
  items: Array<{
    productNameSnapshot: string;
    variantSizeSnapshot: string;
    variantDesignSnapshot: string;
    quantity: number;
    lineTotalPesewas: number;
  }>;
}

let notificationSpy: ((type: "SMS" | "EMAIL", to: string, subjectOrBody: string) => void) | null =
  null;

export function setNotificationSpyForTests(
  spy: ((type: "SMS" | "EMAIL", to: string, subjectOrBody: string) => void) | null
) {
  notificationSpy = spy;
}

/**
 * Sends Ghana SMS via Arkesel v2 API and HTML email receipt via Resend (when email provided).
 * Fails gracefully so external notification hiccups never break payment confirmation.
 */
export async function sendOrderConfirmationNotifications(
  order: OrderNotificationPayload
): Promise<void> {
  const smsBody = `BlackArena: Thank you ${order.customerName.split(" ")[0]}! Order ${order.orderNumber} (${formatGhs(order.totalPesewas)}) is CONFIRMED. We are preparing your items for delivery to ${order.deliveryCity}.`;

  await Promise.allSettled([
    sendGhanaSms(order.customerPhone, smsBody),
    order.customerEmail ? sendReceiptEmail(order) : Promise.resolve(),
  ]);
}

export async function sendOrderStatusUpdateNotification(params: {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  status: "SHIPPED" | "DELIVERED";
}): Promise<void> {
  const message =
    params.status === "SHIPPED"
      ? `BlackArena: Your order ${params.orderNumber} has been dispatched and is on its way to you!`
      : `BlackArena: Your order ${params.orderNumber} has been marked as DELIVERED. Thank you for wearing BlackArena.`;

  await Promise.allSettled([
    sendGhanaSms(params.customerPhone, message),
    params.customerEmail
      ? sendRawEmail(
          params.customerEmail,
          `BlackArena Order ${params.orderNumber} — ${params.status === "SHIPPED" ? "On the Way" : "Delivered"}`,
          `<div style="font-family:sans-serif;background:#0A0A0A;color:#FAF8F5;padding:32px;border:1px solid #2A2A2A;">
            <h2 style="color:#D4AF37;margin-top:0;">BLACKARENA</h2>
            <p>Hi ${escapeHtml(params.customerName)},</p>
            <p>${escapeHtml(message)}</p>
          </div>`
        )
      : Promise.resolve(),
  ]);
}

async function sendGhanaSms(recipientPhone: string, message: string): Promise<void> {
  if (notificationSpy) {
    notificationSpy("SMS", recipientPhone, message);
  }

  const apiKey = process.env.ARKESEL_API_KEY;
  const senderId = (process.env.ARKESEL_SENDER_ID || "BlackArena").slice(0, 11);

  if (!apiKey) {
    if (process.env.NODE_ENV !== "test") {
      console.info(`[BlackArena SMS Preview -> ${recipientPhone}]: ${message}`);
    }
    return;
  }

  const recipientDigits = recipientPhone.replace(/^\+/, "");
  await fetch("https://sms.arkesel.com/api/v2/sms/send", {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      sender: senderId,
      message,
      recipients: [recipientDigits],
    }),
    signal: AbortSignal.timeout(10000),
  });
}

async function sendReceiptEmail(order: OrderNotificationPayload): Promise<void> {
  if (!order.customerEmail) return;

  const subject = `Order Confirmed — ${order.orderNumber} | BlackArena`;
  const rowsHtml = order.items
    .map(
      (i) => `
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #2A2A2A;">
          <strong>${escapeHtml(i.productNameSnapshot)}</strong><br/>
          <span style="color:#A3A3A3;font-size:13px;">Size: ${escapeHtml(i.variantSizeSnapshot)} &bull; Design: ${escapeHtml(i.variantDesignSnapshot)} &times; ${i.quantity}</span>
        </td>
        <td style="padding:8px 0;border-bottom:1px solid #2A2A2A;text-align:right;white-space:nowrap;">
          ${formatGhs(i.lineTotalPesewas)}
        </td>
      </tr>`
    )
    .join("");

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;background:#0A0A0A;color:#FAF8F5;padding:32px;border:1px solid #2A2A2A;">
      <p style="letter-spacing:0.2em;color:#D4AF37;font-weight:700;margin:0 0 8px 0;">BLACKARENA</p>
      <h1 style="font-size:22px;margin:0 0 16px 0;">Order Confirmed</h1>
      <p style="color:#A3A3A3;line-height:1.5;">Thank you, ${escapeHtml(order.customerName)}. Your payment has been verified and we are preparing your pieces.</p>
      <div style="background:#141414;padding:14px 16px;border-left:3px solid #D4AF37;margin:20px 0;">
        <div style="font-size:12px;color:#A3A3A3;text-transform:uppercase;">Order Number</div>
        <div style="font-size:18px;font-weight:700;color:#FAF8F5;">${escapeHtml(order.orderNumber)}</div>
      </div>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;">
        ${rowsHtml}
        <tr>
          <td style="padding:10px 0 4px;color:#A3A3A3;">Subtotal</td>
          <td style="padding:10px 0 4px;text-align:right;">${formatGhs(order.subtotalPesewas)}</td>
        </tr>
        <tr>
          <td style="padding:4px 0;color:#A3A3A3;">Delivery (${escapeHtml(getRegionLabel(order.deliveryRegion))})</td>
          <td style="padding:4px 0;text-align:right;">${formatGhs(order.deliveryFeePesewas)}</td>
        </tr>
        <tr>
          <td style="padding:12px 0 0;font-weight:700;color:#D4AF37;">Total Paid</td>
          <td style="padding:12px 0 0;text-align:right;font-weight:700;color:#D4AF37;">${formatGhs(order.totalPesewas)}</td>
        </tr>
      </table>
      <p style="font-size:13px;color:#A3A3A3;margin-top:24px;">
        <strong>Delivering to:</strong> ${escapeHtml(order.deliveryAddress)}, ${escapeHtml(order.deliveryCity)}, ${escapeHtml(getRegionLabel(order.deliveryRegion))}
      </p>
    </div>
  `;

  await sendRawEmail(order.customerEmail, subject, html);
}

async function sendRawEmail(to: string, subject: string, html: string): Promise<void> {
  if (notificationSpy) {
    notificationSpy("EMAIL", to, subject);
  }

  const resendKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "BlackArena Orders <onboarding@resend.dev>";

  if (!resendKey) {
    if (process.env.NODE_ENV !== "test") {
      console.info(`[BlackArena Email Preview -> ${to}]: ${subject}`);
    }
    return;
  }

  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to: [to], subject, html }),
    signal: AbortSignal.timeout(10000),
  });
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

