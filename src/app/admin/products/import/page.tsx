import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getAdminSessionFromCookies } from "@/lib/auth";
import { AdminNav } from "@/components/admin/AdminNav";
import { AdminProductImportClient } from "@/components/admin/AdminProductImportClient";

export const dynamic = "force-dynamic";

export default async function AdminProductsImportPage() {
  const session = await getAdminSessionFromCookies();
  if (!session) {
    redirect("/admin/login");
  }

  return (
    <div className="min-h-dvh bg-transparent text-alabaster">
      <AdminNav />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link
              href="/admin/products"
              className="text-xs text-ash hover:text-gold inline-flex items-center gap-1 mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Products
            </Link>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              Bulk Import Products
            </h1>
          </div>
        </div>

        <AdminProductImportClient />
      </main>
    </div>
  );
}
