"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  RefreshCw,
  Upload,
} from "lucide-react";
import { formatGhs } from "@/lib/pricing";

interface PreviewRow {
  rowNumber: number;
  status: "valid" | "duplicate" | "error";
  error?: string;
  name: string;
  slug: string;
  category: string;
  priceGhs: number;
  basePricePesewas: number;
  design: string;
  sizes: string[];
}

interface PreviewData {
  summary: {
    total: number;
    valid: number;
    duplicate: number;
    invalid: number;
  };
  rows: PreviewRow[];
}

const SAMPLE_CSV = `name,slug,category,price_ghs,design,sizes,description,image_url,new_drop
"Obsidian Boxy Tee","obsidian-boxy-tee","tees",250,"Black","S,M,L,XL","Heavyweight combed cotton boxy tee with subtle front logo.","/logo.jpg",false
"Arena Snapback","arena-snapback","caps",150,"Black/Gold","ONE_SIZE","Structured snapback cap with embroidered Black Arena lettering.","/logo.jpg",false
`;

export function AdminProductImportClient() {
  const router = useRouter();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const [resultMsg, setResultMsg] = useState<string | null>(null);

  const downloadTemplate = () => {
    const blob = new Blob([SAMPLE_CSV], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "blackarena-products-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const runPreview = async (file: File) => {
    setLoading(true);
    setError(null);
    setResultMsg(null);
    setPreview(null);

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("mode", "preview");

      const res = await fetch("/api/admin/products/import", {
        method: "POST",
        body: fd,
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.data) {
        throw new Error(json?.error?.message || "Could not parse import file.");
      }
      setPreview(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Preview failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    runPreview(file);
    e.target.value = "";
  };

  const handleCommit = async () => {
    if (!selectedFile || !preview || preview.summary.valid === 0) return;
    setCommitting(true);
    setError(null);
    setResultMsg(null);

    try {
      const fd = new FormData();
      fd.append("file", selectedFile);
      fd.append("mode", "commit");

      const res = await fetch("/api/admin/products/import", {
        method: "POST",
        body: fd,
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.data) {
        throw new Error(json?.error?.message || "Import failed.");
      }

      const { createdCount, skippedCount } = json.data;
      setResultMsg(
        `Imported ${createdCount} product${createdCount === 1 ? "" : "s"} into Supabase${skippedCount > 0 ? ` (${skippedCount} skipped)` : ""}.`
      );
      setPreview(null);
      setSelectedFile(null);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed.");
    } finally {
      setCommitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Upload Card */}
      <div className="bg-charcoal border border-borderline p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold uppercase tracking-wider text-alabaster">
              Select CSV or Excel (.xlsx) File
            </h2>
            <p className="text-xs text-ash mt-1">
              Required columns: <code className="text-gold">name</code>,{" "}
              <code className="text-gold">category</code>,{" "}
              <code className="text-gold">price_ghs</code>,{" "}
              <code className="text-gold">description</code>. Existing products are never overwritten.
            </p>
          </div>

          <button
            type="button"
            onClick={downloadTemplate}
            className="min-h-[44px] px-4 bg-graphite border border-borderline text-xs font-semibold uppercase tracking-wider text-alabaster hover:border-gold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <Download className="w-4 h-4 text-gold" />
            Sample CSV
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="min-h-[48px] px-5 bg-gold text-alabaster hover:bg-gold-light text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer transition-colors">
            <Upload className="w-4 h-4" />
            {loading ? "Validating File..." : "Import Files"}
            <input
              type="file"
              accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={handleFileChange}
              disabled={loading || committing}
              className="hidden"
            />
          </label>

          {selectedFile && (
            <span className="text-xs text-ash inline-flex items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4 text-gold" />
              {selectedFile.name}
            </span>
          )}
        </div>

        {error && (
          <div className="p-3.5 bg-red-500/10 border border-red-500/40 text-xs text-red-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>{error}</span>
            {selectedFile && (
              <button
                type="button"
                onClick={() => runPreview(selectedFile)}
                className="min-h-[36px] px-3 border border-red-400/50 text-red-200 text-xs font-semibold uppercase inline-flex items-center gap-1.5 self-start sm:self-auto"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Retry
              </button>
            )}
          </div>
        )}

        {resultMsg && (
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/40 text-xs text-emerald-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {resultMsg}
            </span>
            <Link
              href="/admin/products"
              className="min-h-[38px] px-4 bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 font-semibold uppercase tracking-wider inline-flex items-center justify-center"
            >
              View Products
            </Link>
          </div>
        )}
      </div>

      {/* Preview Table / Cards */}
      {preview && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-charcoal border border-borderline p-3">
              <p className="text-[11px] uppercase text-ash">Total Rows</p>
              <p className="text-lg font-bold text-alabaster">{preview.summary.total}</p>
            </div>
            <div className="bg-charcoal border border-emerald-500/30 p-3">
              <p className="text-[11px] uppercase text-emerald-400">Ready to Import</p>
              <p className="text-lg font-bold text-emerald-300">{preview.summary.valid}</p>
            </div>
            <div className="bg-charcoal border border-amber-500/30 p-3">
              <p className="text-[11px] uppercase text-amber-300">Duplicates Skipped</p>
              <p className="text-lg font-bold text-amber-300">{preview.summary.duplicate}</p>
            </div>
            <div className="bg-charcoal border border-red-500/30 p-3">
              <p className="text-[11px] uppercase text-red-400">Invalid Rows</p>
              <p className="text-lg font-bold text-red-400">{preview.summary.invalid}</p>
            </div>
          </div>

          {/* Mobile Stacked Preview */}
          <div className="md:hidden space-y-3">
            {preview.rows.map((r) => (
              <div
                key={r.rowNumber}
                className="bg-charcoal border border-borderline p-4 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-alabaster">
                    Row {r.rowNumber}: {r.name || "(Untitled)"}
                  </span>
                  <span
                    className={`px-2 py-0.5 uppercase text-[10px] font-bold ${
                      r.status === "valid"
                        ? "bg-emerald-500/15 text-emerald-300"
                        : r.status === "duplicate"
                          ? "bg-amber-500/15 text-amber-300"
                          : "bg-red-500/15 text-red-300"
                    }`}
                  >
                    {r.status}
                  </span>
                </div>
                <p className="text-ash">
                  {r.category || "-"} &bull; {formatGhs(r.basePricePesewas)} &bull; {r.design} ({r.sizes.join(", ")})
                </p>
                {r.error && (
                  <p className="text-red-400 inline-flex items-start gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{r.error}</span>
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* Desktop Preview Table */}
          <div className="hidden md:block bg-charcoal border border-borderline overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-borderline text-ash uppercase">
                  <th className="p-3">Row</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Product</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Price</th>
                  <th className="p-3">Details / Error</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderline">
                {preview.rows.map((r) => (
                  <tr key={r.rowNumber}>
                    <td className="p-3 font-mono text-ash">#{r.rowNumber}</td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 uppercase text-[10px] font-bold ${
                          r.status === "valid"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : r.status === "duplicate"
                              ? "bg-amber-500/15 text-amber-300"
                              : "bg-red-500/15 text-red-300"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="p-3">
                      <p className="font-medium text-alabaster">{r.name || "(Missing)"}</p>
                      <p className="font-mono text-[11px] text-ash">/{r.slug}</p>
                    </td>
                    <td className="p-3 uppercase text-ash">{r.category || "-"}</td>
                    <td className="p-3 font-semibold text-alabaster">
                      {formatGhs(r.basePricePesewas)}
                    </td>
                    <td className="p-3">
                      {r.error ? (
                        <span className="text-red-400">{r.error}</span>
                      ) : (
                        <span className="text-ash">
                          {r.design} &bull; {r.sizes.join(", ")}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3">
            <button
              type="button"
              disabled={committing || preview.summary.valid === 0}
              onClick={handleCommit}
              className="min-h-[48px] px-6 bg-gold text-alabaster hover:bg-gold-light text-xs font-bold uppercase tracking-wider disabled:opacity-40 cursor-pointer"
            >
              {committing
                ? "Importing Products..."
                : `Confirm Import (${preview.summary.valid} Product${preview.summary.valid === 1 ? "" : "s"})`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
