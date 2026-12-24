"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

export function DeleteProductButton({
  productId,
  productName,
}: {
  productId: string;
  productName: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const handleDelete = async () => {
    if (
      !window.confirm(
        `Delete "${productName}"? (If orders exist for this item, it will be safely archived instead.)`
      )
    ) {
      return;
    }

    setBusy(true);
    try {
      const res = await fetch(`/api/admin/products/${productId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      disabled={busy}
      onClick={handleDelete}
      aria-label={`Delete ${productName}`}
      className="min-h-[36px] px-2.5 border border-borderline text-ash hover:text-red-400 hover:border-red-500/40 inline-flex items-center gap-1 text-xs cursor-pointer"
    >
      <Trash2 className="w-3.5 h-3.5" />
      <span>{busy ? "..." : "Delete"}</span>
    </button>
  );
}

