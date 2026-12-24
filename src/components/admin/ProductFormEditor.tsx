"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Plus, Trash2, Upload } from "lucide-react";
import { CATEGORIES, PRODUCT_SIZES, type ProductSizeKey } from "@/lib/constants";

export interface EditableImage {
  url: string;
  publicId: string;
  alt: string;
  design?: string | null;
}

export interface EditableVariant {
  id?: string;
  sku: string;
  size: ProductSizeKey;
  design: string;
  colorHex: string;
  priceGhs: string;
  stock: number | null;
  isActive: boolean;
}

export interface EditableProductInitial {
  id?: string;
  name: string;
  slug: string;
  description: string;
  category: "tees" | "hoodies" | "caps" | "sets" | "accessories";
  basePriceGhs: string;
  isFeatured: boolean;
  isNewArrival: boolean;
  isArchived: boolean;
  images: EditableImage[];
  variants: EditableVariant[];
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function ProductFormEditor({
  initial,
  mode,
}: {
  initial?: EditableProductInitial;
  mode: "create" | "edit";
}) {
  const router = useRouter();

  const [name, setName] = useState(initial?.name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(
    Boolean(initial?.slug)
  );
  const [category, setCategory] = useState<
    "tees" | "hoodies" | "caps" | "sets" | "accessories"
  >(initial?.category ?? "tees");
  const [basePriceGhs, setBasePriceGhs] = useState(
    initial?.basePriceGhs ?? "280.00"
  );
  const [description, setDescription] = useState(initial?.description ?? "");
  const [isFeatured, setIsFeatured] = useState(initial?.isFeatured ?? false);
  const [isNewArrival, setIsNewArrival] = useState(
    initial?.isNewArrival ?? true
  );
  const [isArchived, setIsArchived] = useState(initial?.isArchived ?? false);

  const [images, setImages] = useState<EditableImage[]>(initial?.images ?? []);
  const [manualImageUrl, setManualImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);

  const [variants, setVariants] = useState<EditableVariant[]>(
    initial?.variants ?? [
      {
        sku: "BA-NEW-BLK-M",
        size: "M",
        design: "Obsidian Black",
        colorHex: "#0A0A0A",
        priceGhs: "280.00",
        stock: 10,
        isActive: true,
      },
      {
        sku: "BA-NEW-BLK-L",
        size: "L",
        design: "Obsidian Black",
        colorHex: "#0A0A0A",
        priceGhs: "280.00",
        stock: 10,
        isActive: true,
      },
    ]
  );

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!slugManuallyEdited) {
      setSlug(slugify(val));
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.data?.url) {
        throw new Error(json?.error?.message || "Image upload failed.");
      }

      setImages((prev) => [
        ...prev,
        {
          url: json.data.url,
          publicId: json.data.publicId || "",
          alt: name || "BlackArena product image",
          design: "",
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const addManualImage = () => {
    const trimmed = manualImageUrl.trim();
    if (!trimmed) return;
    setImages((prev) => [
      ...prev,
      {
        url: trimmed,
        publicId: "",
        alt: name || "BlackArena product image",
        design: "",
      },
    ]);
    setManualImageUrl("");
  };

  const addVariantRow = () => {
    const rand = Math.floor(100 + Math.random() * 900);
    setVariants((prev) => [
      ...prev,
      {
        sku: `BA-${category.toUpperCase()}-${rand}`,
        size: "L",
        design: "Obsidian Black",
        colorHex: "#0A0A0A",
        priceGhs: basePriceGhs || "280.00",
        stock: 5,
        isActive: true,
      },
    ]);
  };

  const updateVariantRow = (
    idx: number,
    patch: Partial<EditableVariant>
  ) => {
    setVariants((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, ...patch } : row))
    );
  };

  const removeVariantRow = (idx: number) => {
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const basePricePesewas = Math.round(Number(basePriceGhs) * 100);
      const payload = {
        name,
        slug,
        description,
        category,
        basePricePesewas,
        isFeatured,
        isNewArrival,
        isArchived,
        images: images.map((img) => ({
          url: img.url,
          publicId: img.publicId || "",
          alt: img.alt || name,
          design: img.design?.trim() || null,
        })),
        variants: variants.map((v) => ({
          id: v.id,
          sku: v.sku,
          size: v.size,
          design: v.design,
          colorHex: /^#[0-9A-Fa-f]{6}$/.test(v.colorHex)
            ? v.colorHex
            : "#0A0A0A",
          pricePesewas: Math.round(Number(v.priceGhs) * 100),
          stock:
            v.stock === null
              ? null
              : Math.max(0, Math.round(Number(v.stock))),
          isActive: v.isActive,
        })),
      };

      const url =
        mode === "create"
          ? "/api/admin/products"
          : `/api/admin/products/${initial?.id}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(json?.error?.message || "Failed to save product.");
      }

      router.push("/admin/products");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save product.");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {error && (
        <div
          role="alert"
          className="p-4 bg-red-500/10 border border-red-500/40 text-red-300 text-sm"
        >
          {error}
        </div>
      )}

      {/* Core Metadata */}
      <section className="bg-charcoal border border-borderline p-6 space-y-4">
        <h2 className="font-display text-base font-bold uppercase tracking-wider border-b border-borderline pb-3">
          Product Details
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-ash mb-1.5">
              Product Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Arena Crest Heavyweight Tee"
              className="w-full min-h-[44px] px-3.5 bg-obsidian border border-borderline text-alabaster focus:outline-none focus:border-gold"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-ash mb-1.5">
              URL Slug *
            </label>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => {
                setSlugManuallyEdited(true);
                setSlug(e.target.value);
              }}
              placeholder="arena-crest-heavyweight-tee"
              className="w-full min-h-[44px] px-3.5 bg-obsidian border border-borderline text-alabaster font-mono text-sm focus:outline-none focus:border-gold"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-ash mb-1.5">
              Category *
            </label>
            <select
              value={category}
              onChange={(e) =>
                setCategory(
                  e.target.value as "tees" | "hoodies" | "caps" | "sets" | "accessories"
                )
              }
              className="w-full min-h-[44px] px-3 bg-obsidian border border-borderline text-alabaster focus:outline-none focus:border-gold"
            >
              {CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-ash mb-1.5">
              Display Base Price (GHS) *
            </label>
            <input
              type="number"
              step="0.01"
              min="1"
              required
              value={basePriceGhs}
              onChange={(e) => setBasePriceGhs(e.target.value)}
              className="w-full min-h-[44px] px-3.5 bg-obsidian border border-borderline text-alabaster focus:outline-none focus:border-gold"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-ash mb-1.5">
            Description &amp; Fabric Details *
          </label>
          <textarea
            rows={4}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe GSM weight, fit, embroidery/print details, and garment care..."
            className="w-full p-3.5 bg-obsidian border border-borderline text-alabaster focus:outline-none focus:border-gold"
          />
        </div>

        <div className="flex flex-wrap gap-6 pt-2 text-sm">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="accent-gold w-4 h-4"
            />
            <span>Featured on Home Page</span>
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isNewArrival}
              onChange={(e) => setIsNewArrival(e.target.checked)}
              className="accent-gold w-4 h-4"
            />
            <span>New Arrival Badge</span>
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isArchived}
              onChange={(e) => setIsArchived(e.target.checked)}
              className="accent-gold w-4 h-4"
            />
            <span className="text-amber-300">Archive (Hide from Storefront)</span>
          </label>
        </div>
      </section>

      {/* Product Images */}
      <section className="bg-charcoal border border-borderline p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-borderline pb-3">
          <h2 className="font-display text-base font-bold uppercase tracking-wider">
            Product Imagery ({images.length})
          </h2>

          <label className="min-h-[40px] px-4 bg-graphite border border-gold/60 text-gold text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer hover:bg-gold hover:text-obsidian transition-colors">
            <Upload className="w-4 h-4" />
            {uploading ? "Uploading..." : "Upload Image File"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handleFileUpload}
              disabled={uploading}
              className="hidden"
            />
          </label>
        </div>

        <div className="flex gap-2">
          <input
            type="url"
            value={manualImageUrl}
            onChange={(e) => setManualImageUrl(e.target.value)}
            placeholder="Or paste an existing Cloudinary / https:// image URL..."
            className="flex-1 min-h-[42px] px-3.5 bg-obsidian border border-borderline text-sm text-alabaster focus:outline-none focus:border-gold"
          />
          <button
            type="button"
            onClick={addManualImage}
            className="px-4 bg-graphite border border-borderline text-xs font-semibold uppercase tracking-wider hover:border-gold cursor-pointer"
          >
            Add URL
          </button>
        </div>

        {images.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
            {images.map((img, idx) => (
              <div
                key={`${img.url}-${idx}`}
                className="p-3 bg-obsidian border border-borderline space-y-2"
              >
                <div className="relative aspect-[4/5] bg-graphite overflow-hidden">
                  <Image
                    src={img.url}
                    alt={img.alt || "Preview"}
                    fill
                    sizes="240px"
                    className="object-cover"
                  />
                </div>
                <input
                  type="text"
                  value={img.design ?? ""}
                  onChange={(e) =>
                    setImages((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, design: e.target.value } : item
                      )
                    )
                  }
                  placeholder="Optional design match (e.g. Obsidian Black)"
                  className="w-full px-2.5 py-1.5 bg-charcoal border border-borderline text-xs text-alabaster"
                />
                <button
                  type="button"
                  onClick={() =>
                    setImages((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="text-xs text-red-400 hover:underline inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove Photo
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Variants & Stock Matrix */}
      <section className="bg-charcoal border border-borderline p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-borderline pb-3">
          <div>
            <h2 className="font-display text-base font-bold uppercase tracking-wider">
              Variants &amp; Stock ({variants.length})
            </h2>
            <p className="text-xs text-ash mt-0.5">
              Each Size + Design combination has its own SKU, GHS price, and live stock count.
            </p>
          </div>
          <button
            type="button"
            onClick={addVariantRow}
            className="min-h-[40px] px-4 bg-graphite border border-borderline text-xs font-semibold uppercase tracking-wider text-gold hover:border-gold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Variant
          </button>
        </div>

        <div className="space-y-3">
          {variants.map((v, idx) => (
            <div
              key={v.id || `new-${idx}`}
              className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 p-3 bg-obsidian border border-borderline items-end"
            >
              <div className="col-span-1 sm:col-span-2">
                <label className="block text-[10px] uppercase text-ash mb-1">
                  Size
                </label>
                <select
                  value={v.size}
                  onChange={(e) =>
                    updateVariantRow(idx, {
                      size: e.target.value as ProductSizeKey,
                    })
                  }
                  className="w-full min-h-[38px] px-2 bg-charcoal border border-borderline text-xs text-alabaster"
                >
                  {PRODUCT_SIZES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-span-1 sm:col-span-3">
                <label className="block text-[10px] uppercase text-ash mb-1">
                  Design / Colour
                </label>
                <input
                  type="text"
                  required
                  value={v.design}
                  onChange={(e) =>
                    updateVariantRow(idx, { design: e.target.value })
                  }
                  placeholder="Obsidian Black"
                  className="w-full min-h-[38px] px-2.5 bg-charcoal border border-borderline text-xs text-alabaster"
                />
              </div>

              <div className="col-span-1 sm:col-span-1">
                <label className="block text-[10px] uppercase text-ash mb-1">
                  Swatch
                </label>
                <input
                  type="color"
                  value={v.colorHex}
                  onChange={(e) =>
                    updateVariantRow(idx, { colorHex: e.target.value })
                  }
                  className="w-full h-[38px] bg-charcoal border border-borderline cursor-pointer"
                />
              </div>

              <div className="col-span-1 sm:col-span-2">
                <label className="block text-[10px] uppercase text-ash mb-1">
                  SKU
                </label>
                <input
                  type="text"
                  required
                  value={v.sku}
                  onChange={(e) =>
                    updateVariantRow(idx, { sku: e.target.value })
                  }
                  className="w-full min-h-[38px] px-2 bg-charcoal border border-borderline text-xs font-mono text-alabaster"
                />
              </div>

              <div className="col-span-1 sm:col-span-2">
                <label className="block text-[10px] uppercase text-ash mb-1">
                  Price (GHS)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={v.priceGhs}
                  onChange={(e) =>
                    updateVariantRow(idx, { priceGhs: e.target.value })
                  }
                  className="w-full min-h-[38px] px-2 bg-charcoal border border-borderline text-xs text-alabaster"
                />
              </div>

              <div className="col-span-1 sm:col-span-1">
                <label className="block text-[10px] uppercase text-ash mb-1">
                  Stock (blank = unlimited)
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="∞"
                  value={v.stock ?? ""}
                  onChange={(e) =>
                    updateVariantRow(idx, {
                      stock:
                        e.target.value === ""
                          ? null
                          : Math.max(0, Number(e.target.value)),
                    })
                  }
                  className="w-full min-h-[38px] px-2 bg-charcoal border border-borderline text-xs text-alabaster"
                />
              </div>

              <div className="col-span-2 sm:col-span-1 flex justify-end">
                <button
                  type="button"
                  disabled={variants.length <= 1}
                  onClick={() => removeVariantRow(idx)}
                  aria-label="Remove variant row"
                  className="min-h-[38px] px-2.5 text-ash hover:text-red-400 disabled:opacity-30 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={() => router.push("/admin/products")}
          className="min-h-[48px] px-6 border border-borderline text-xs font-semibold uppercase tracking-wider text-ash hover:text-alabaster cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="min-h-[48px] px-8 bg-gold text-alabaster font-bold text-xs uppercase tracking-wider hover:bg-gold-light disabled:opacity-60 cursor-pointer"
        >
          {saving
            ? "Saving..."
            : mode === "create"
              ? "Publish Product"
              : "Save Changes"}
        </button>
      </div>
    </form>
  );
}
