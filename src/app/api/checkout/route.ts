import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkoutRequestSchema } from "@/lib/validations";
import { jsonError, zodValidationError } from "@/lib/api-response";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { validateStockAvailability } from "@/lib/stock";
import { calculateOrderTotals } from "@/lib/pricing";
import { normalizeGhanaPhone, synthesizePaystackEmail } from "@/lib/phone";
import {
  generateOrderNumber,
  generatePaymentReference,
} from "@/lib/order-service";
import {
  getPaystackChannels,
  initializePaystackTransaction,
  mapMomoNetworkToPaystackCode,
} from "@/lib/paystack";
import { validateDiscountCode } from "@/lib/discount";
import {
  computeShippingFeeForMethod,
  getActiveShippingMethods,
} from "@/lib/shipping";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit({
    key: `checkout:${ip}`,
    limit: 10,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return jsonError(
      "RATE_LIMITED",
      `Too many checkout attempts. Please try again in ${rl.retryAfterSeconds}s.`,
      429
    );
  }

  const rawBody = await request.json().catch(() => null);
  const parsed = checkoutRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return zodValidationError(parsed.error);
  }

  const { items: rawItems, customer, payment, shippingMethodId, discountCode } =
    parsed.data;

  // 1. Fetch authoritative variants from database
  const uniqueVariantIds = Array.from(
    new Set(rawItems.map((i) => i.variantId))
  );
  const dbVariants = await prisma.productVariant.findMany({
    where: { id: { in: uniqueVariantIds } },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          isArchived: true,
        },
      },
    },
  });

  // 2. Server-side stock check
  let stockCheck;
  try {
    stockCheck = validateStockAvailability(rawItems, dbVariants);
  } catch (err) {
    return jsonError(
      "VALIDATION_ERROR",
      err instanceof Error ? err.message : "Invalid item quantities.",
      400
    );
  }

  if (!stockCheck.valid) {
    return jsonError(
      "OUT_OF_STOCK",
      "Some items in your bag are out of stock or have fewer units remaining.",
      409,
      { unavailableItems: stockCheck.issues }
    );
  }

  // 3. Recompute prices, shipping method fee, & discount strictly on server in pesewas
  const variantMap = new Map(dbVariants.map((v) => [v.id, v]));
  const priceMap = new Map(dbVariants.map((v) => [v.id, v.pricePesewas]));

  const shippingMethods = await getActiveShippingMethods();
  const chosenShipping =
    shippingMethods.find((m) => m.id === shippingMethodId) ??
    shippingMethods[0];

  const baseTotals = calculateOrderTotals(
    stockCheck.aggregatedItems,
    priceMap,
    customer.deliveryRegion,
    0
  );

  const deliveryFeePesewas = chosenShipping
    ? computeShippingFeeForMethod(chosenShipping, baseTotals.subtotalPesewas)
    : 0;

  let appliedDiscountCode: string | null = null;
  let discountPesewas = 0;
  if (discountCode) {
    const disc = await validateDiscountCode(
      discountCode,
      baseTotals.subtotalPesewas
    );
    if (!disc.valid) {
      return jsonError("INVALID_DISCOUNT", disc.message, 400);
    }
    appliedDiscountCode = disc.code;
    discountPesewas = disc.discountPesewas;
  }

  const totalPesewas = Math.max(
    100,
    baseTotals.subtotalPesewas - discountPesewas + deliveryFeePesewas
  );

  const totals = {
    ...baseTotals,
    deliveryFeePesewas,
    discountPesewas,
    totalPesewas,
  };

  const normalizedMomoPhone =
    payment.method === "MOMO" && payment.momoPhone
      ? normalizeGhanaPhone(payment.momoPhone)
      : null;

  const orderNumber = generateOrderNumber();
  const reference = generatePaymentReference();

  // 4. Create PENDING Order + OrderItems + INITIALIZED Payment in one DB transaction
  const created = await prisma.$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        orderNumber,
        status: "PENDING",
        customerName: customer.fullName,
        customerPhone: customer.phone,
        customerEmail: customer.email,
        deliveryAddress: customer.deliveryAddress,
        deliveryApartment: customer.deliveryApartment,
        deliveryCity: customer.deliveryCity,
        deliveryRegion: customer.deliveryRegion,
        ghanaPostGps: customer.ghanaPostGps,
        deliveryNotes: customer.deliveryNotes,
        marketingOptIn: customer.marketingOptIn,
        shippingMethodId: chosenShipping?.id ?? "standard",
        discountCode: appliedDiscountCode,
        discountPesewas: totals.discountPesewas,
        paymentMethod: payment.method,
        momoNetwork: payment.method === "MOMO" ? payment.momoNetwork ?? null : null,
        momoPhone: normalizedMomoPhone,
        subtotalPesewas: totals.subtotalPesewas,
        deliveryFeePesewas: totals.deliveryFeePesewas,
        totalPesewas: totals.totalPesewas,
        items: {
          create: totals.lines.map((line) => {
            const v = variantMap.get(line.variantId)!;
            return {
              productId: v.product.id,
              variantId: v.id,
              productNameSnapshot: v.product.name,
              variantSizeSnapshot: v.size,
              variantDesignSnapshot: v.design,
              skuSnapshot: v.sku,
              unitPricePesewas: line.unitPricePesewas,
              quantity: line.quantity,
              lineTotalPesewas: line.lineTotalPesewas,
            };
          }),
        },
        payments: {
          create: {
            provider: "PAYSTACK",
            reference,
            channel: payment.method === "MOMO" ? "mobile_money" : "card",
            momoProvider: mapMomoNetworkToPaystackCode(payment.momoNetwork),
            amountPesewas: totals.totalPesewas,
            currency: "GHS",
            status: "INITIALIZED",
          },
        },
      },
      include: { payments: true },
    });

    return order;
  });

  // 5. Initialize Paystack transaction
  const appBaseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    request.nextUrl.origin;
  const callbackUrl = `${appBaseUrl}/order/${encodeURIComponent(orderNumber)}`;
  const paystackEmail = synthesizePaystackEmail(customer.phone, customer.email);

  try {
    const paystackInit = await initializePaystackTransaction({
      reference,
      email: paystackEmail,
      amountPesewas: totals.totalPesewas,
      orderNumber,
      callbackUrl,
      paymentMethod: payment.method,
      momoNetwork: payment.momoNetwork,
      momoPhone: normalizedMomoPhone,
      customerName: customer.fullName,
      customerPhone: customer.phone,
    });

    await prisma.payment.update({
      where: { reference },
      data: {
        accessCode: paystackInit.accessCode,
        authorizationUrl: paystackInit.authorizationUrl,
      },
    });

    return NextResponse.json(
      {
        data: {
          orderNumber,
          subtotalPesewas: totals.subtotalPesewas,
          discountPesewas: totals.discountPesewas,
          deliveryFeePesewas: totals.deliveryFeePesewas,
          totalPesewas: totals.totalPesewas,
          currency: "GHS",
          email: customer.email,
          channels: getPaystackChannels(payment.method),
          paystack: {
            authorizationUrl: paystackInit.authorizationUrl,
            accessCode: paystackInit.accessCode,
            reference: paystackInit.reference,
          },
        },
      },
      { status: 201 }
    );
  } catch (err) {
    // Cleanly cancel uninitialized order so no dangling payment confused state remains
    await prisma.$transaction([
      prisma.payment.update({
        where: { reference },
        data: {
          status: "FAILED",
          gatewayResponse:
            err instanceof Error ? err.message.slice(0, 240) : "Init failed",
        },
      }),
      prisma.order.update({
        where: { id: created.id },
        data: { status: "CANCELLED" },
      }),
    ]);

    return jsonError(
      "PAYMENT_GATEWAY_ERROR",
      "Could not connect to payment gateway. You have not been charged — please try again.",
      502
    );
  }
}

