import React from "react";
import { redirect } from "next/navigation";
import { getAdminSessionFromCookies } from "@/lib/auth";
import { AdminNav } from "@/components/admin/AdminNav";
import { ProductFormEditor } from "@/components/admin/ProductFormEditor";

export default async function NewProductPage() {
  const session = await getAdminSessionFromCookies();
  if (!session) {
    redirect("/admin/login");
  }

  return (
    <div className="min-h-dvh bg-transparent text-alabaster">
      <AdminNav />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-gold">
            Catalog Management
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">
            Add New Product
          </h1>
        </div>
        <ProductFormEditor mode="create" />
      </main>
    </div>
  );
}

