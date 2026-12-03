import { z } from "zod";
import {
  CATEGORIES,
  GHANA_REGIONS,
  MAX_QTY_PER_ITEM,
  MOMO_NETWORKS,
  PRODUCT_SIZES,
} from "./constants";
import { isValidGhanaPhone, normalizeGhanaPhone } from "./phone";
import { sanitizeMultilineText, sanitizeText } from "./sanitize";

const categoryCodes = CATEGORIES.map((c) => c.slug) as [
  "tees",
  "hoodies",
  "sets",
  "accessories",
];
const regionCodes = GHANA_REGIONS.map((r) => r.code) as [
  (typeof GHANA_REGIONS)[number]["code"],
  ...(typeof GHANA_REGIONS)[number]["code"][],
];
const momoCodes = MOMO_NETWORKS.map((m) => m.code) as ["MTN", "TELECEL", "AT"];

export const cartItemSchema = z.object({
  variantId: z.string().min(1, "Variant selection is required."),
  quantity: z
    .number()
    .int("Quantity must be a whole number.")
    .min(1, "Minimum quantity is 1.")
    .max(MAX_QTY_PER_ITEM, `Maximum quantity per item is ${MAX_QTY_PER_ITEM}.`),
});

export const cartValidateSchema = z.object({
  items: z.array(cartItemSchema).max(50, "Too many distinct items in cart."),
});

const requiredEmailSchema = z
  .string()
  .trim()
  .min(1, "Email is required for your receipt and payment.")
  .transform((val) => val.toLowerCase())
  .refine(
    (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
    "Please enter a valid email address."
  );

const optionalShortText = (maxLen: number, label: string) =>
  z
    .union([z.string(), z.null(), z.undefined()])
    .transform((val) => {
      if (!val) return null;
      const cleaned = sanitizeText(val);
      return cleaned.length > 0 ? cleaned : null;
    })
    .refine(
      (val) => val === null || val.length <= maxLen,
      `${label} must be ${maxLen} characters or fewer.`
    );

const ghanaPhoneField = z
  .string()
  .min(1, "Phone number is required.")
  .refine(
    (val) => isValidGhanaPhone(val),
    "Enter a valid Ghana mobile number (e.g. 0241234567 or +233241234567)."
  )
  .transform((val) => normalizeGhanaPhone(val));

export const checkoutRequestSchema = z
  .object({
    items: z
      .array(cartItemSchema)
      .min(1, "Your cart is empty.")
      .max(30, "Too many items in a single order."),
    customer: z.object({
      firstName: z
        .string()
        .transform(sanitizeText)
        .optional()
        .default(""),
      lastName: z
        .string()
        .transform(sanitizeText)
        .optional()
        .default(""),
      fullName: z
        .string()
        .transform(sanitizeText)
        .optional()
        .default(""),
      phone: ghanaPhoneField,
      email: requiredEmailSchema,
      marketingOptIn: z.boolean().optional().default(false),
      deliveryRegion: z.enum(regionCodes, {
        errorMap: () => ({ message: "Please select a valid region in Ghana." }),
      }),
      deliveryCity: z
        .string()
        .transform(sanitizeText)
        .pipe(
          z
            .string()
            .min(2, "Please enter your city or town.")
            .max(100, "City name is too long.")
        ),
      deliveryAddress: z
        .string()
        .transform(sanitizeText)
        .pipe(
          z
            .string()
            .min(5, "Please enter your delivery address.")
            .max(300, "Delivery address is too long.")
        ),
      deliveryApartment: optionalShortText(200, "Apartment or landmark"),
      ghanaPostGps: optionalShortText(40, "GhanaPost GPS address"),
      deliveryNotes: optionalShortText(300, "Delivery notes"),
    }),
    shippingMethodId: z.string().trim().min(1).max(40).default("standard"),
    discountCode: optionalShortText(40, "Discount code"),
    payment: z.object({
      method: z.enum(["MOMO", "CARD"], {
        errorMap: () => ({ message: "Choose Card or Mobile Money." }),
      }),
      momoNetwork: z.enum(momoCodes).optional().nullable(),
      momoPhone: z.string().optional().nullable(),
    }),
  })
  .superRefine((data, ctx) => {
    const combinedName =
      data.customer.fullName.trim() ||
      `${data.customer.firstName} ${data.customer.lastName}`.trim();
    if (combinedName.length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["customer", "firstName"],
        message: "Please enter your first and last name.",
      });
    }
  })
  .transform((data) => {
    const resolvedFullName =
      data.customer.fullName.trim() ||
      `${data.customer.firstName} ${data.customer.lastName}`.trim();
    return {
      ...data,
      customer: {
        ...data.customer,
        fullName: resolvedFullName,
      },
    };
  });

export type CheckoutRequestInput = z.infer<typeof checkoutRequestSchema>;

export const adminLoginSchema = z.object({
  email: z.string().trim().email("Enter a valid admin email."),
  password: z.string().min(6, "Password is required.").max(200),
});

export const productImageSchema = z.object({
  url: z.string().min(1, "Image URL is required."),
  publicId: z.string().default(""),
  alt: z.string().transform(sanitizeText).default("BlackArena product image"),
  design: z.string().transform(sanitizeText).optional().nullable(),
});

export const adminVariantInputSchema = z.object({
  id: z.string().optional(),
  sku: z
    .string()
    .transform((s) => sanitizeText(s).toUpperCase())
    .pipe(z.string().min(2, "SKU is required.").max(80)),
  size: z.enum(PRODUCT_SIZES),
  design: z
    .string()
    .transform(sanitizeText)
    .pipe(z.string().min(1, "Design / colour is required.").max(80)),
  colorHex: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Colour hex must look like #0A0A0A.")
    .optional()
    .nullable(),
  pricePesewas: z.number().int().min(100, "Price must be at least GHS 1.00."),
  stock: z.number().int().min(0, "Stock cannot be negative.").nullable(),
  imageUrl: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
});

export const adminProductSchema = z.object({
  name: z
    .string()
    .transform(sanitizeText)
    .pipe(z.string().min(2, "Product name is required.").max(160)),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug must contain lowercase letters, numbers, and hyphens only."
    )
    .max(180),
  description: z
    .string()
    .transform(sanitizeMultilineText)
    .pipe(z.string().min(10, "Description must be at least 10 characters.").max(4000)),
  category: z.enum(categoryCodes),
  basePricePesewas: z.number().int().min(100, "Base price must be at least GHS 1.00."),
  isFeatured: z.boolean().default(false),
  isNewArrival: z.boolean().default(true),
  isArchived: z.boolean().default(false),
  images: z.array(productImageSchema).min(1, "Upload at least one product image."),
  variants: z
    .array(adminVariantInputSchema)
    .min(1, "Add at least one size + design variant."),
});

export const adminOrderUpdateSchema = z.object({
  status: z.enum(["PENDING", "PAID", "SHIPPED", "DELIVERED", "CANCELLED", "EXPIRED"]),
  notifyCustomer: z.boolean().default(true),
});

