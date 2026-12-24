import { z } from "zod";
import {
  CATEGORIES,
  MAX_QTY_PER_ITEM,
  PRODUCT_SIZES,
} from "./constants";
import { sanitizeMultilineText, sanitizeText } from "./sanitize";

const categoryCodes = CATEGORIES.map((c) => c.slug) as ["tees", "hoodies", "caps"];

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
  isNewArrival: z.boolean().default(false),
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

