import React from "react";
import { redirect } from "next/navigation";
import { getAdminSessionFromCookies } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AdminNav } from "@/components/admin/AdminNav";
import { AdminDiscountsClient } from "@/components/admin/AdminDiscountsClient";

export const dynamic = "force-dynamic";

export default async function AdminDiscountsPage() {
  const session = await getAdminSessionFromCookies();
  if (!session) {
    redirect("/admin/login");
  }

  const codes = await prisma.discountCode.findMany({
    orderBy: { createdAt: "desc" },
  });

  const serialized = codes.map((c) => ({
    id: c.id,
    code: c.code,
    type: c.type,
    value: c.value,
    startsAt: c.startsAt ? c.startsAt.toISOString() : null,
    endsAt: c.endsAt ? c.endsAt.toISOString() : null,
    usageLimit: c.usageLimit,
    usedCount: c.usedCount,
    active: c.active,
  }));

  return (
    <div className="min-h-dvh bg-transparent text-alabaster">
      <AdminNav />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-gold">
            Promotions
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">
            Discount Codes
          </h1>
        </div>
        <AdminDiscountsClient initialCodes={serialized} />
      </main>
    </div>
  );
}
