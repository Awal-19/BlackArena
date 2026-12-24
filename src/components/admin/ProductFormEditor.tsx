"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Plus, RefreshCw, Trash2, Upload } from "lucide-react";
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
    initial?.isNewArrival ?? false
  );
  const [isArchived, setIsArchived] = useState(initial?.isArchived ?? false);

  const [images, setImages] = useState<EditableImage[]>(initial?.images ?? []);
  const [manualImageUrl, setManualImageUrl] = useState("");
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [stagedUploads, setStagedUploads] = useState<
    Array<{
      id: string;
      file: File;
      previewUrl: string;
      status: "pending" | "uploading" | "error";
      error?: string;
    }>
  >([]);
  const [uploadProgress, setUploadProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [uploadSummary, setUploadSummary] = useState<string | null>(null);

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

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    setError(null);
    setUploadSummary(null);
    const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
    const maxBytes = 5 * 1024 * 1024;
    const rejected: string[] = [];
    const nextStaged: Array<{
      id: string;
      file: File;
      previewUrl: string;
      status: "pending" | "uploading" | "error";
    }> = [];

    for (const file of files) {
      if (!allowedTypes.has(file.type) && !/\.(jpe?g|png|webp)$/i.test(file.name)) {
        rejected.push(`${file.name} (unsupported format)`);
        continue;
      }
      if (file.size > maxBytes) {
        rejected.push(`${file.name} (exceeds 5 MB)`);
        continue;
      }
      nextStaged.push({
        id: `${file.name}-${file.size}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        status: "pending",
      });
    }

    if (rejected.length > 0) {
      setError(`Skipped invalid file(s): ${rejected.join(", ")}. Only JPG, JPEG, PNG, and WEBP up to 5 MB are allowed.`);
    }
    if (nextStaged.length > 0) {
      setStagedUploads((prev) => [...prev, ...nextStaged]);
    }
    e.target.value = "";
  };

  const removeStagedUpload = (id: string) => {
    setStagedUploads((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const uploadStagedItems = async (targetIds?: string[]) => {
    const queue = stagedUploads.filter((item) =>
      targetIds ? targetIds.includes(item.id) : item.status !== "uploading"
    );
    if (queue.length === 0) return;

    setUploading(true);
    setError(null);
    setUploadSummary(null);
    setUploadProgress({ done: 0, total: queue.length });

    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      setStagedUploads((prev) =>
        prev.map((s) =>
          s.id === item.id ? { ...s, status: "uploading", error: undefined } : s
        )
      );

      try {
        const fd = new FormData();
        fd.append("file", item.file);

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
        URL.revokeObjectURL(item.previewUrl);
        setStagedUploads((prev) => prev.filter((s) => s.id !== item.id));
        successCount++;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Upload failed.";
        setStagedUploads((prev) =>
          prev.map((s) =>
            s.id === item.id ? { ...s, status: "error", error: msg } : s
          )
        );
        failCount++;
      } finally {
        setUploadProgress({ done: i + 1, total: queue.length });
      }
    }

    setUploading(false);
    setUploadProgress(null);
    if (successCount > 0 && failCount === 0) {
      setUploadSummary(`Uploaded ${successCount} image${successCount > 1 ? "s" : ""} to Cloudinary. Click Save to persist on this product.`);
    } else if (failCount > 0) {
      setError(`${failCount} image${failCount > 1 ? "s" : ""} failed to upload. You can retry failed uploads below.`);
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
            <span>NEW DROP Badge</span>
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
      <section className="bg-charcoal border border-borderline p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-borderline pb-3">
          <div>
            <h2 className="font-display text-base font-bold uppercase tracking-wider">
              Product Imagery ({images.length})
            </h2>
            <p className="text-xs text-ash mt-0.5">
              Select JPG, JPEG, PNG, or WEBP photos directly from your phone or computer.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="min-h-[44px] px-4 bg-graphite border border-gold/60 text-gold text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer hover:bg-gold hover:text-obsidian transition-colors">
              <Upload className="w-4 h-4" />
              Import Files
              <input
                type="file"
                multiple
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={handleFileSelect}
                disabled={uploading}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={() => setShowUrlInput((s) => !s)}
              className="min-h-[44px] px-3 border border-borderline text-xs text-ash hover:text-alabaster cursor-pointer"
            >
              {showUrlInput ? "Hide URL" : "Paste URL"}
            </button>
          </div>
        </div>

        {uploadSummary && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/40 text-xs text-emerald-300">
            {uploadSummary}
          </div>
        )}

        {/* Staged Previews Before Confirming Upload */}
        {stagedUploads.length > 0 && (
          <div className="p-4 bg-obsidian border border-gold/40 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-gold">
                Ready to Upload ({stagedUploads.length})
                {uploadProgress &&
                  ` — Uploading ${uploadProgress.done}/${uploadProgress.total}...`}
              </p>
              <div className="flex flex-wrap gap-2">
                {stagedUploads.some((s) => s.status === "error") && (
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() =>
                      uploadStagedItems(
                        stagedUploads
                          .filter((s) => s.status === "error")
                          .map((s) => s.id)
                      )
                    }
                    className="min-h-[40px] px-3 border border-amber-400/50 text-amber-300 text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Retry Failed
                  </button>
                )}
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => uploadStagedItems()}
                  className="min-h-[40px] px-4 bg-gold text-alabaster text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 hover:bg-gold-light cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? "Uploading..." : `Upload ${stagedUploads.length} Photo${stagedUploads.length > 1 ? "s" : ""}`}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {stagedUploads.map((item) => (
                <div
                  key={item.id}
                  className="p-2 bg-charcoal border border-borderline space-y-2"
                >
                  <div className="relative aspect-[4/5] bg-graphite overflow-hidden p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.previewUrl}
                      alt={item.file.name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <p className="text-[11px] text-alabaster truncate">
                    {item.file.name}
                  </p>
                  {item.status === "uploading" && (
                    <p className="text-[11px] text-gold">Uploading...</p>
                  )}
                  {item.status === "error" && (
                    <p className="text-[11px] text-red-400 line-clamp-2">
                      {item.error || "Upload failed"}
                    </p>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => removeStagedUpload(item.id)}
                      className="min-h-[32px] text-xs text-red-400 hover:underline inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                    {item.status === "error" && (
                      <button
                        type="button"
                        disabled={uploading}
                        onClick={() => uploadStagedItems([item.id])}
                        className="min-h-[32px] text-xs text-gold hover:underline inline-flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" /> Retry
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {showUrlInput && (
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="url"
              value={manualImageUrl}
              onChange={(e) => setManualImageUrl(e.target.value)}
              placeholder="Paste an existing Cloudinary / https:// image URL..."
              className="flex-1 min-h-[44px] px-3.5 bg-obsidian border border-borderline text-sm text-alabaster focus:outline-none focus:border-gold"
            />
            <button
              type="button"
              onClick={addManualImage}
              className="min-h-[44px] px-4 bg-graphite border border-borderline text-xs font-semibold uppercase tracking-wider hover:border-gold cursor-pointer"
            >
              Add URL
            </button>
          </div>
        )}

        {images.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
            {images.map((img, idx) => (
              <div
                key={`${img.url}-${idx}`}
                className="p-3 bg-obsidian border border-borderline space-y-2"
              >
                <div className="relative aspect-[4/5] bg-graphite overflow-hidden p-2">
                  <Image
                    src={img.url}
                    alt={img.alt || "Preview"}
                    fill
                    sizes="240px"
                    className="object-contain"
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
                  className="w-full px-2.5 py-2 bg-charcoal border border-borderline text-xs text-alabaster"
                />
                <button
                  type="button"
                  onClick={() =>
                    setImages((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="min-h-[36px] text-xs text-red-400 hover:underline inline-flex items-center gap-1"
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
