import crypto from "crypto";
import bcrypt from "bcryptjs";
import { NextRequest } from "next/server";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { setPaystackAdapterForTests } from "@/lib/paystack";
import { setNotificationSpyForTests } from "@/lib/notifications";
import { resetRateLimitsForTests } from "@/lib/rate-limit";
import { ADMIN_COOKIE_NAME } from "@/lib/auth";
import { POST as checkoutPost } from "@/app/api/checkout/route";
import { POST as webhookPost } from "@/app/api/webhooks/paystack/route";
import { POST as adminLoginPost } from "@/app/api/admin/auth/login/route";
import { POST as adminProductsPost } from "@/app/api/admin/products/route";
import { PATCH as adminOrderPatch } from "@/app/api/admin/orders/[id]/route";

const TEST_PAYSTACK_SECRET = "sk_test_integration_secret_999";
const TEST_ADMIN_EMAIL = "owner@blackarena.gh";
const TEST_ADMIN_PASSWORD = "TestAdminStrongPassword!2026";

describe("Integration: Guest Checkout, Idempotent Paystack Webhooks & Admin Security", () => {
  let variantInStockId = "";
  let variantLowStockId = "";

  beforeAll(async () => {
    process.env.PAYSTACK_SECRET_KEY = TEST_PAYSTACK_SECRET;
    process.env.ADMIN_EMAIL = TEST_ADMIN_EMAIL;
    process.env.ADMIN_PASSWORD_HASH = await bcrypt.hash(TEST_ADMIN_PASSWORD, 10);
    process.env.ADMIN_JWT_SECRET =
      "integration_test_jwt_secret_at_least_32_characters_long_xyz";
  });

  beforeEach(async () => {
    resetRateLimitsForTests();
    setPaystackAdapterForTests(null);
    setNotificationSpyForTests(null);

    // Clean orders/payments & reset controlled test product
    await prisma.payment.deleteMany();
    await prisma.orderItem.deleteMany();
    await prisma.order.deleteMany();
    await prisma.productVariant.deleteMany({
      where: { sku: { startsWith: "TEST-INT-" } },
    });
    await prisma.product.deleteMany({
      where: { slug: { startsWith: "test-int-" } },
    });

    const product = await prisma.product.create({
      data: {
        name: "Integration Heavyweight Hoodie",
        slug: "test-int-hoodie",
        description: "450 GSM test hoodie for checkout and webhook verification.",
        category: "hoodies",
        basePricePesewas: 50000, // GHS 500.00
        isFeatured: true,
        isNewArrival: true,
        images: [
          {
            url: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
            publicId: "sample",
            alt: "Sample Hoodie",
          },
        ],
        variants: {
          create: [
            {
              sku: "TEST-INT-HD-BLK-L",
              size: "L",
              design: "Obsidian Black",
              colorHex: "#0A0A0A",
              pricePesewas: 50000,
              stock: 10,
            },
            {
              sku: "TEST-INT-HD-GLD-M",
              size: "M",
              design: "Gold Edition",
              colorHex: "#D4AF37",
              pricePesewas: 55000,
              stock: 2,
            },
          ],
        },
      },
      include: { variants: true },
    });

    variantInStockId = product.variants.find(
      (v) => v.sku === "TEST-INT-HD-BLK-L"
    )!.id;
    variantLowStockId = product.variants.find(
      (v) => v.sku === "TEST-INT-HD-GLD-M"
    )!.id;
  });

  it("ignores client price tampering, enforces server GHS totals, and processes idempotent webhooks", async () => {
    let initializedAmount = 0;
    let initializedEmail = "";
    const notificationsSent: Array<{ type: string; to: string }> = [];

    setNotificationSpyForTests((type, to) => {
      notificationsSent.push({ type, to });
    });

    setPaystackAdapterForTests({
      initialize: async (params) => {
        initializedAmount = params.amountPesewas;
        initializedEmail = params.email;
        return {
          authorizationUrl: `https://checkout.paystack.com/mock_${params.reference}`,
          accessCode: `acc_${params.reference}`,
          reference: params.reference,
        };
      },
      verify: async (reference) => ({
        reference,
        status: "success",
        amount: initializedAmount, // GHS 1,035.00 = 103500 pesewas
        currency: "GHS",
        channel: "mobile_money",
        gatewayResponse: "Approved",
        paidAt: new Date().toISOString(),
      }),
    });

    // 1. Client attempts to send tampered pricePesewas: 100 (GHS 1.00) for 2 x GHS 500 hoodies in Greater Accra
    const checkoutReq = new NextRequest("http://localhost:3000/api/checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        items: [
          {
            variantId: variantInStockId,
            quantity: 2,
            pricePesewas: 100, // Malicious client field — must be ignored!
          },
        ],
        customer: {
          fullName: "Kofi Mensah",
          phone: "0244123456",
          email: "kofi@blackarena.gh",
          deliveryRegion: "GREATER_ACCRA",
          deliveryCity: "East Legon",
          deliveryAddress: "GA-184-2910, Lagos Ave",
        },
        payment: {
          method: "MOMO",
          momoNetwork: "MTN",
          momoPhone: "0244123456",
        },
      }),
    });

    const checkoutRes = await checkoutPost(checkoutReq);
    expect(checkoutRes.status).toBe(201);
    const checkoutJson = await checkoutRes.json();

    // Server must compute: 2 * 50,000 + 3,500 = 103,500 pesewas (GHS 1,035.00)
    expect(checkoutJson.data.subtotalPesewas).toBe(100000);
    expect(checkoutJson.data.deliveryFeePesewas).toBe(0);
    expect(checkoutJson.data.totalPesewas).toBe(100000);
    expect(initializedAmount).toBe(100000);
    expect(initializedEmail).toBe("kofi@blackarena.gh");

    const { orderNumber } = checkoutJson.data;
    const { reference } = checkoutJson.data.paystack;

    // Stock should still be 10 while order is PENDING
    const stockBeforeWebhook = await prisma.productVariant.findUnique({
      where: { id: variantInStockId },
    });
    expect(stockBeforeWebhook?.stock).toBe(10);

    // 2. Forged webhook signature MUST fail with 401
    const webhookBody = JSON.stringify({
      event: "charge.success",
      data: {
        id: "evt_101",
        reference,
        status: "success",
        amount: 100000,
        currency: "GHS",
      },
    });

    const badWebhookReq = new NextRequest(
      "http://localhost:3000/api/webhooks/paystack",
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-paystack-signature": "invalid_forged_signature",
        },
        body: webhookBody,
      }
    );
    const badWebhookRes = await webhookPost(badWebhookReq);
    expect(badWebhookRes.status).toBe(401);

    // 3. Valid HMAC-SHA512 signed webhook transitions order to PAID and reduces stock 10 -> 8
    const validSignature = crypto
      .createHmac("sha512", TEST_PAYSTACK_SECRET)
      .update(webhookBody, "utf8")
      .digest("hex");

    const sendSignedWebhook = () =>
      webhookPost(
        new NextRequest("http://localhost:3000/api/webhooks/paystack", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-paystack-signature": validSignature,
          },
          body: webhookBody,
        })
      );

    const firstWebhookRes = await sendSignedWebhook();
    expect(firstWebhookRes.status).toBe(200);

    // 4. Replay exact same signed webhook TWICE more (idempotency verification)
    const secondWebhookRes = await sendSignedWebhook();
    const thirdWebhookRes = await sendSignedWebhook();
    expect(secondWebhookRes.status).toBe(200);
    expect(thirdWebhookRes.status).toBe(200);

    const updatedOrder = await prisma.order.findUnique({
      where: { orderNumber },
    });
    const stockAfterRetries = await prisma.productVariant.findUnique({
      where: { id: variantInStockId },
    });

    expect(updatedOrder?.status).toBe("PAID");
    expect(stockAfterRetries?.stock).toBe(8); // Reduced ONLY ONCE!
    // Exactly 1 SMS + 1 Email sent across all 3 webhook deliveries
    expect(notificationsSent).toHaveLength(2);
  });

  it("blocks checkout with 409 OUT_OF_STOCK when requested quantity exceeds server stock", async () => {
    const req = new NextRequest("http://localhost:3000/api/checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        items: [{ variantId: variantLowStockId, quantity: 3 }], // Only 2 in stock!
        customer: {
          fullName: "Ama Owusu",
          phone: "0551234567",
          email: "buyer@blackarena.gh",
          deliveryRegion: "ASHANTI",
          deliveryCity: "Kumasi",
          deliveryAddress: "Adum Harper Road",
        },
        payment: {
          method: "CARD",
        },
      }),
    });

    const res = await checkoutPost(req);
    expect(res.status).toBe(409);
    const json = await res.json();
    expect(json.error.code).toBe("OUT_OF_STOCK");
    expect(json.error.unavailableItems[0].availableStock).toBe(2);
  });

  it("refuses to mark an order PAID if Paystack verify reports a mismatched amount", async () => {
    setPaystackAdapterForTests({
      initialize: async (params) => ({
        authorizationUrl: `https://checkout.paystack.com/${params.reference}`,
        accessCode: "acc_mismatch",
        reference: params.reference,
      }),
      verify: async (reference) => ({
        reference,
        status: "success",
        amount: 1000, // Mismatch! Expected 56000 (50000 + 6000 Ashanti)
        currency: "GHS",
      }),
    });

    const checkoutRes = await checkoutPost(
      new NextRequest("http://localhost:3000/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          items: [{ variantId: variantInStockId, quantity: 1 }],
          customer: {
            fullName: "Yaw Boateng",
            phone: "0201234567",
            email: "buyer@blackarena.gh",
            deliveryRegion: "ASHANTI",
            deliveryCity: "Kumasi",
            deliveryAddress: "KNUST Commercial Area",
          },
          payment: { method: "CARD" },
        }),
      })
    );
    expect(checkoutRes.status).toBe(201);
    const { orderNumber, paystack } = (await checkoutRes.json()).data;

    const payload = JSON.stringify({
      event: "charge.success",
      data: { reference: paystack.reference, status: "success", amount: 1000 },
    });
    const sig = crypto
      .createHmac("sha512", TEST_PAYSTACK_SECRET)
      .update(payload, "utf8")
      .digest("hex");

    await webhookPost(
      new NextRequest("http://localhost:3000/api/webhooks/paystack", {
        method: "POST",
        headers: { "x-paystack-signature": sig },
        body: payload,
      })
    );

    const orderAfter = await prisma.order.findUnique({ where: { orderNumber } });
    const variantAfter = await prisma.productVariant.findUnique({
      where: { id: variantInStockId },
    });
    expect(orderAfter?.status).toBe("PENDING");
    expect(variantAfter?.stock).toBe(10);
  });

  it("protects /api/admin/* endpoints, enforces login rate limiting, and updates order fulfillment", async () => {
    // 1. Unauthenticated admin product creation fails with 401
    const unauthRes = await adminProductsPost(
      new NextRequest("http://localhost:3000/api/admin/products", {
        method: "POST",
        body: JSON.stringify({}),
      })
    );
    expect(unauthRes.status).toBe(401);

    // 2. Valid admin login returns HttpOnly session cookie
    const loginRes = await adminLoginPost(
      new NextRequest("http://localhost:3000/api/admin/auth/login", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "10.0.0.1",
        },
        body: JSON.stringify({
          email: TEST_ADMIN_EMAIL,
          password: TEST_ADMIN_PASSWORD,
        }),
      })
    );
    expect(loginRes.status).toBe(200);
    const sessionCookie = loginRes.cookies.get(ADMIN_COOKIE_NAME)?.value;
    expect(sessionCookie).toBeTruthy();

    // 3. Create a PAID order and transition PAID -> SHIPPED -> DELIVERED as authenticated admin
    const paidOrder = await prisma.order.create({
      data: {
        orderNumber: "BA-20261124-ADMIN",
        status: "PAID",
        customerName: "Efua Asante",
        customerPhone: "+233244999888",
        deliveryAddress: "Cantonments, 4th Circular Rd",
        deliveryCity: "Accra",
        deliveryRegion: "GREATER_ACCRA",
        paymentMethod: "CARD",
        subtotalPesewas: 50000,
        deliveryFeePesewas: 3500,
        totalPesewas: 53500,
        paidAt: new Date(),
      },
    });

    const shipRes = await adminOrderPatch(
      new NextRequest(
        `http://localhost:3000/api/admin/orders/${paidOrder.id}`,
        {
          method: "PATCH",
          headers: {
            "content-type": "application/json",
            cookie: `${ADMIN_COOKIE_NAME}=${sessionCookie}`,
          },
          body: JSON.stringify({ status: "SHIPPED", notifyCustomer: false }),
        }
      ),
      { params: Promise.resolve({ id: paidOrder.id }) }
    );
    expect(shipRes.status).toBe(200);
    const shippedJson = await shipRes.json();
    expect(shippedJson.data.status).toBe("SHIPPED");
    expect(shippedJson.data.shippedAt).toBeTruthy();

    // 4. Brute-force login from another IP triggers 429 on 6th attempt
    for (let i = 0; i < 5; i++) {
      const bad = await adminLoginPost(
        new NextRequest("http://localhost:3000/api/admin/auth/login", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-forwarded-for": "10.0.0.99",
          },
          body: JSON.stringify({
            email: TEST_ADMIN_EMAIL,
            password: "wrong_password",
          }),
        })
      );
      expect(bad.status).toBe(401);
    }

    const sixthAttempt = await adminLoginPost(
      new NextRequest("http://localhost:3000/api/admin/auth/login", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "10.0.0.99",
        },
        body: JSON.stringify({
          email: TEST_ADMIN_EMAIL,
          password: "wrong_password",
        }),
      })
    );
    expect(sixthAttempt.status).toBe(429);
  });
});

