import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { CategorySlug, ProductSize } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getAdminSessionFromRequest } from "@/lib/auth";
import { jsonError } from "@/lib/api-response";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sanitizeMultilineText, sanitizeText } from "@/lib/sanitize";
import { PRODUCT_SIZES, type ProductSizeKey } from "@/lib/constants";

const MAX_IMPORT_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_IMPORT_ROWS = 200;
const VALID_CATEGORIES = new Set<string>([
  "tees",
  "hoodies",
  "caps",
  "sets",
  "accessories",
]);
const VALID_SIZES = new Set<string>(PRODUCT_SIZES);

function slugify(val: string): string {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function parseCsvText(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  const clean = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && clean[i + 1] === "\n") i++;
      row.push(field);
      if (row.some((c) => c.trim() !== "")) {
        rows.push(row);
      }
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  row.push(field);
  if (row.some((c) => c.trim() !== "")) {
    rows.push(row);
  }
  return rows;
}

async function extractRowsFromFile(file: File): Promise<Record<string, string>[]> {
  const lower = file.name.toLowerCase();
  const buf = await file.arrayBuffer();

  let matrix: string[][] = [];

  if (lower.endsWith(".csv") || file.type === "text/csv") {
    const text = new TextDecoder("utf-8").decode(buf);
    matrix = parseCsvText(text);
  } else if (lower.endsWith(".xlsx")) {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buf);
    const sheet = workbook.worksheets[0];
    if (!sheet) {
      throw new Error("Excel file has no worksheets.");
    }
    sheet.eachRow((row) => {
      const vals: string[] = [];
      for (let col = 1; col <= row.cellCount; col++) {
        const cell = row.getCell(col);
        vals.push(cell.text ?? String(cell.value ?? ""));
      }
      if (vals.some((v) => v.trim() !== "")) {
        matrix.push(vals);
      }
    });
  } else {
    throw new Error("Unsupported file format. Please upload a .csv or .xlsx file.");
  }

  if (matrix.length < 2) {
    throw new Error("File must include a header row and at least one product row.");
  }

  const headers = matrix[0].map((h) =>
    h
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/(^_|_$)/g, "")
  );

  const records: Record<string, string>[] = [];
  for (let i = 1; i < matrix.length; i++) {
    const row = matrix[i];
    const obj: Record<string, string> = {};
    headers.forEach((key, idx) => {
      if (key) obj[key] = (row[idx] ?? "").trim();
    });
    records.push(obj);
  }
  return records;
}

export interface ParsedImportRow {
  rowNumber: number;
  status: "valid" | "duplicate" | "error";
  error?: string;
  name: string;
  slug: string;
  category: string;
  priceGhs: number;
  basePricePesewas: number;
  description: string;
  design: string;
  sizes: ProductSizeKey[];
  imageUrl: string;
  isNewArrival: boolean;
}

export async function POST(request: NextRequest) {
  const session = await getAdminSessionFromRequest(request);
  if (!session) {
    return jsonError("UNAUTHORIZED", "Admin authentication required.", 401);
  }

  const ip = getClientIp(request);
  const rl = checkRateLimit({
    key: `admin-import:${ip}`,
    limit: 20,
    windowMs: 15 * 60 * 1000,
  });
  if (!rl.allowed) {
    return jsonError(
      "RATE_LIMITED",
      "Too many import requests. Please wait a few minutes.",
      429
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const mode = formData.get("mode") === "commit" ? "commit" : "preview";

    if (!(file instanceof File)) {
      return jsonError("VALIDATION_ERROR", "Please select a CSV or Excel (.xlsx) file.", 400);
    }
    if (file.size > MAX_IMPORT_BYTES) {
      return jsonError("VALIDATION_ERROR", "Import file must be 2 MB or smaller.", 400);
    }

    const rawRecords = await extractRowsFromFile(file);
    if (rawRecords.length > MAX_IMPORT_ROWS) {
      return jsonError(
        "VALIDATION_ERROR",
        `Maximum ${MAX_IMPORT_ROWS} products per import file.`,
        400
      );
    }

    const existingProducts = await prisma.product.findMany({
      select: { slug: true },
    });
    const existingSlugs = new Set(existingProducts.map((p) => p.slug));
    const seenSlugsInFile = new Set<string>();

    const parsedRows: ParsedImportRow[] = rawRecords.map((r, index) => {
      const rowNumber = index + 2; // 1-indexed + header row
      const name = sanitizeText(r.name || r.product_name || "");
      const rawSlug = r.slug || name;
      const slug = slugify(rawSlug);
      const description = sanitizeMultilineText(r.description || "");
      const categoryRaw = (r.category || "").trim().toLowerCase();
      const priceRaw = Number(
        (r.price_ghs || r.price || r.base_price_ghs || "").replace(/[^0-9.]/g, "")
      );
      const design = sanitizeText(r.design || r.colour || r.color || "Black") || "Black";
      const imageUrl = (r.image_url || r.imageurl || r.image || "").trim() || "/logo.jpg";
      const newDropRaw = (r.new_drop || r.is_new_arrival || r.isnewarrival || "").toLowerCase();
      const isNewArrival = newDropRaw === "true" || newDropRaw === "1" || newDropRaw === "yes";

      const defaultSizes: ProductSizeKey[] =
        categoryRaw === "caps" ? ["ONE_SIZE"] : ["S", "M", "L", "XL"];
      const sizesInput = (r.sizes || "")
        .split(/[|,;/]+/)
        .map((s) => s.trim().toUpperCase().replace(/\s+/g, "_"))
        .filter(Boolean);
      const sizes = (
        sizesInput.length > 0 ? sizesInput : defaultSizes
      ) as ProductSizeKey[];

      const errors: string[] = [];
      if (name.length < 2 || name.length > 160) {
        errors.push("Name must be 2–160 characters");
      }
      if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
        errors.push("Invalid slug");
      }
      if (description.length < 10) {
        errors.push("Description must be at least 10 characters");
      }
      if (!VALID_CATEGORIES.has(categoryRaw)) {
        errors.push("Category must be tees, hoodies, caps, sets, or accessories");
      }
      if (!Number.isFinite(priceRaw) || priceRaw < 1) {
        errors.push("Price (GHS) must be at least 1");
      }
      if (sizes.some((s) => !VALID_SIZES.has(s))) {
        errors.push("Invalid size (use XS, S, M, L, XL, XXL, ONE_SIZE)");
      }
      if (
        imageUrl &&
        !imageUrl.startsWith("/") &&
        !imageUrl.startsWith("https://")
      ) {
        errors.push("Image URL must start with / or https://");
      }

      const basePricePesewas = Number.isFinite(priceRaw)
        ? Math.round(priceRaw * 100)
        : 0;

      if (errors.length > 0) {
        return {
          rowNumber,
          status: "error",
          error: errors.join("; "),
          name,
          slug,
          category: categoryRaw,
          priceGhs: Number.isFinite(priceRaw) ? priceRaw : 0,
          basePricePesewas,
          description,
          design,
          sizes,
          imageUrl,
          isNewArrival,
        };
      }

      if (existingSlugs.has(slug) || seenSlugsInFile.has(slug)) {
        return {
          rowNumber,
          status: "duplicate",
          error: existingSlugs.has(slug)
            ? `Slug "/${slug}" already exists in catalog`
            : `Duplicate slug "/${slug}" inside this file`,
          name,
          slug,
          category: categoryRaw,
          priceGhs: priceRaw,
          basePricePesewas,
          description,
          design,
          sizes,
          imageUrl,
          isNewArrival,
        };
      }

      seenSlugsInFile.add(slug);

      return {
        rowNumber,
        status: "valid",
        name,
        slug,
        category: categoryRaw,
        priceGhs: priceRaw,
        basePricePesewas,
        description,
        design,
        sizes,
        imageUrl,
        isNewArrival,
      };
    });

    const summary = {
      total: parsedRows.length,
      valid: parsedRows.filter((r) => r.status === "valid").length,
      duplicate: parsedRows.filter((r) => r.status === "duplicate").length,
      invalid: parsedRows.filter((r) => r.status === "error").length,
    };

    if (mode === "preview") {
      return NextResponse.json({ data: { summary, rows: parsedRows } });
    }

    let createdCount = 0;
    const commitErrors: Array<{ rowNumber: number; slug: string; error: string }> = [];

    for (const row of parsedRows) {
      if (row.status !== "valid") continue;

      const skuPrefix = row.slug
        .replace(/[^a-z0-9]/gi, "")
        .slice(0, 6)
        .toUpperCase();
      const rand = Math.floor(100 + Math.random() * 900);

      try {
        await prisma.product.create({
          data: {
            name: row.name,
            slug: row.slug,
            description: row.description,
            category: row.category as CategorySlug,
            basePricePesewas: row.basePricePesewas,
            isFeatured: false,
            isNewArrival: row.isNewArrival,
            isArchived: false,
            images: [
              {
                url: row.imageUrl,
                publicId: "",
                alt: row.name,
                design: row.design,
              },
            ],
            variants: {
              create: row.sizes.map((size) => ({
                sku: `BA-${skuPrefix}-${rand}-${size === "ONE_SIZE" ? "OS" : size}`,
                size: size as ProductSize,
                design: row.design,
                colorHex: "#0A0A0A",
                pricePesewas: row.basePricePesewas,
                stock: null,
                isActive: true,
              })),
            },
          },
        });
        createdCount++;
      } catch (err) {
        commitErrors.push({
          rowNumber: row.rowNumber,
          slug: row.slug,
          error: err instanceof Error ? err.message : "Database insert failed.",
        });
      }
    }

    return NextResponse.json({
      data: {
        createdCount,
        skippedCount: summary.duplicate + summary.invalid,
        commitErrors,
        summary,
      },
    });
  } catch (err) {
    return jsonError(
      "IMPORT_ERROR",
      err instanceof Error ? err.message : "Could not process import file.",
      400
    );
  }
}
