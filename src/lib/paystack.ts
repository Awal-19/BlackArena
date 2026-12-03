import crypto from "crypto";
import { MOMO_NETWORKS } from "./constants";

export interface PaystackInitParams {
  reference: string;
  email: string;
  amountPesewas: number;
  orderNumber: string;
  callbackUrl: string;
  paymentMethod: "MOMO" | "CARD";
  momoNetwork?: "MTN" | "TELECEL" | "AT" | null;
  momoPhone?: string | null;
  customerName: string;
  customerPhone: string;
}

export interface PaystackInitResult {
  authorizationUrl: string;
  accessCode: string;
  reference: string;
}

export interface PaystackVerifiedTransaction {
  reference: string;
  status: "success" | "failed" | "abandoned" | "pending";
  amount: number;
  currency: string;
  channel?: string;
  gatewayResponse?: string;
  paidAt?: string | null;
}

export function getPaystackSecretKey(): string {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) {
    throw new Error("PAYSTACK_SECRET_KEY environment variable is not configured.");
  }
  return key;
}

export function isLocalPaystackSimulatorMode(): boolean {
  const key = process.env.PAYSTACK_SECRET_KEY ?? "";
  return (
    process.env.NODE_ENV !== "production" &&
    key.startsWith("sk_test_local_")
  );
}

/**
 * Cryptographically verifies Paystack's x-paystack-signature header
 * using HMAC-SHA512 and timingSafeEqual.
 */
export function verifyPaystackSignature(
  rawBody: string,
  signatureHeader: string | null | undefined,
  secretOverride?: string
): boolean {
  if (!signatureHeader || typeof signatureHeader !== "string") {
    return false;
  }
  const secret = secretOverride ?? process.env.PAYSTACK_SECRET_KEY;
  if (!secret) {
    return false;
  }

  const expectedHex = crypto
    .createHmac("sha512", secret)
    .update(rawBody, "utf8")
    .digest("hex");

  const sigBuf = Buffer.from(signatureHeader.trim().toLowerCase(), "utf8");
  const expectedBuf = Buffer.from(expectedHex.toLowerCase(), "utf8");

  if (sigBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(sigBuf, expectedBuf);
}

export function getPaystackChannels(
  method: "MOMO" | "CARD"
): ["mobile_money"] | ["card"] {
  return method === "MOMO" ? ["mobile_money"] : ["card"];
}

export function mapMomoNetworkToPaystackCode(
  network?: "MTN" | "TELECEL" | "AT" | null
): string | null {
  if (!network) return null;
  return MOMO_NETWORKS.find((m) => m.code === network)?.paystackProvider ?? null;
}

/**
 * Allows tests to inject mock gateway adapters without monkey-patching global fetch.
 */
export interface PaystackAdapter {
  initialize: (params: PaystackInitParams) => Promise<PaystackInitResult>;
  verify: (reference: string) => Promise<PaystackVerifiedTransaction>;
}

let customAdapter: PaystackAdapter | null = null;

export function setPaystackAdapterForTests(adapter: PaystackAdapter | null): void {
  customAdapter = adapter;
}

export async function initializePaystackTransaction(
  params: PaystackInitParams
): Promise<PaystackInitResult> {
  if (customAdapter) {
    return customAdapter.initialize(params);
  }

  if (isLocalPaystackSimulatorMode()) {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const simUrl = new URL("/checkout/sandbox", baseUrl);
    simUrl.searchParams.set("reference", params.reference);
    simUrl.searchParams.set("orderNumber", params.orderNumber);
    simUrl.searchParams.set("method", params.paymentMethod);
    if (params.momoNetwork) {
      simUrl.searchParams.set("network", params.momoNetwork);
    }
    return {
      authorizationUrl: simUrl.toString(),
      accessCode: `sim_${params.reference}`,
      reference: params.reference,
    };
  }

  const secretKey = getPaystackSecretKey();
  const channels =
    params.paymentMethod === "MOMO" ? ["mobile_money"] : ["card"];

  const response = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: params.email,
      amount: params.amountPesewas,
      currency: "GHS",
      reference: params.reference,
      callback_url: params.callbackUrl,
      channels,
      metadata: {
        orderNumber: params.orderNumber,
        customerName: params.customerName,
        customerPhone: params.customerPhone,
        paymentMethod: params.paymentMethod,
        momoNetwork: params.momoNetwork ?? undefined,
        momoProviderCode: mapMomoNetworkToPaystackCode(params.momoNetwork) ?? undefined,
        momoPhone: params.momoPhone ?? undefined,
        custom_fields: [
          {
            display_name: "Order Number",
            variable_name: "order_number",
            value: params.orderNumber,
          },
          {
            display_name: "Customer Phone",
            variable_name: "customer_phone",
            value: params.customerPhone,
          },
        ],
      },
    }),
    signal: AbortSignal.timeout(15000),
  });

  const json = await response.json().catch(() => null);

  if (!response.ok || !json?.status || !json?.data?.authorization_url) {
    const reason = json?.message ?? `Paystack HTTP ${response.status}`;
    throw new Error(`Failed to initialize Paystack payment: ${reason}`);
  }

  return {
    authorizationUrl: json.data.authorization_url as string,
    accessCode: json.data.access_code as string,
    reference: json.data.reference as string,
  };
}

export async function verifyPaystackTransaction(
  reference: string
): Promise<PaystackVerifiedTransaction> {
  if (customAdapter) {
    return customAdapter.verify(reference);
  }

  const secretKey = getPaystackSecretKey();
  const response = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${secretKey}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    }
  );

  const json = await response.json().catch(() => null);
  if (!response.ok || !json?.status || !json?.data) {
    const reason = json?.message ?? `Paystack verify HTTP ${response.status}`;
    throw new Error(`Failed to verify Paystack transaction: ${reason}`);
  }

  const d = json.data;
  const rawStatus = String(d.status ?? "").toLowerCase();
  const mappedStatus: PaystackVerifiedTransaction["status"] =
    rawStatus === "success"
      ? "success"
      : rawStatus === "failed"
        ? "failed"
        : rawStatus === "abandoned"
          ? "abandoned"
          : "pending";

  return {
    reference: String(d.reference),
    status: mappedStatus,
    amount: Number(d.amount),
    currency: String(d.currency ?? "GHS").toUpperCase(),
    channel: d.channel ? String(d.channel) : undefined,
    gatewayResponse: d.gateway_response ? String(d.gateway_response) : undefined,
    paidAt: d.paid_at ? String(d.paid_at) : null,
  };
}

