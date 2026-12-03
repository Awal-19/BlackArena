"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { MAX_QTY_PER_ITEM } from "@/lib/constants";

export interface LocalCartItem {
  variantId: string;
  productId: string;
  slug: string;
  productName: string;
  size: string;
  design: string;
  colorHex?: string | null;
  unitPricePesewas: number;
  quantity: number;
  maxStock: number;
  imageUrl: string;
}

interface CartContextValue {
  items: LocalCartItem[];
  hydrated: boolean;
  totalQuantity: number;
  estimatedSubtotalPesewas: number;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: Omit<LocalCartItem, "quantity">, qtyToAdd: number) => void;
  updateQuantity: (variantId: string, nextQty: number) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
  syncFromServerValidation: (
    serverItems: Array<{
      variantId: string;
      unitPricePesewas: number;
      availableStock: number;
      adjustedQuantity: number;
      status: "AVAILABLE" | "QUANTITY_ADJUSTED" | "OUT_OF_STOCK" | "UNAVAILABLE";
    }>
  ) => void;
}

const STORAGE_KEY = "blackarena_cart_v1";

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<LocalCartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Hydrate from localStorage on client mount & listen across tabs
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setItems(parsed.filter((i) => i && typeof i.variantId === "string" && i.quantity > 0));
        }
      }
    } catch {
      // Ignore corrupted local storage
    } finally {
      setHydrated(true);
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        try {
          const next = e.newValue ? JSON.parse(e.newValue) : [];
          if (Array.isArray(next)) setItems(next);
        } catch {
          // ignore
        }
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  // Persist to localStorage whenever cart updates after initial hydration
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota exceptions
    }
  }, [items, hydrated]);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const addItem = useCallback(
    (incoming: Omit<LocalCartItem, "quantity">, qtyToAdd: number) => {
      setItems((prev) => {
        const existingIndex = prev.findIndex(
          (i) => i.variantId === incoming.variantId
        );
        const cap = Math.min(incoming.maxStock, MAX_QTY_PER_ITEM);
        if (cap <= 0) return prev;

        if (existingIndex >= 0) {
          const updated = [...prev];
          const existing = updated[existingIndex];
          updated[existingIndex] = {
            ...existing,
            ...incoming,
            quantity: Math.min(cap, existing.quantity + qtyToAdd),
          };
          return updated;
        }

        return [
          ...prev,
          {
            ...incoming,
            quantity: Math.min(cap, Math.max(1, qtyToAdd)),
          },
        ];
      });
      setIsDrawerOpen(true);
    },
    []
  );

  const updateQuantity = useCallback((variantId: string, nextQty: number) => {
    setItems((prev) => {
      if (nextQty <= 0) {
        return prev.filter((i) => i.variantId !== variantId);
      }
      return prev.map((item) => {
        if (item.variantId !== variantId) return item;
        const cap = Math.min(item.maxStock || MAX_QTY_PER_ITEM, MAX_QTY_PER_ITEM);
        return {
          ...item,
          quantity: Math.min(cap, Math.max(1, Math.round(nextQty))),
        };
      });
    });
  }, []);

  const removeItem = useCallback((variantId: string) => {
    setItems((prev) => prev.filter((i) => i.variantId !== variantId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const syncFromServerValidation = useCallback(
    (
      serverItems: Array<{
        variantId: string;
        unitPricePesewas: number;
        availableStock: number;
        adjustedQuantity: number;
        status:
          | "AVAILABLE"
          | "QUANTITY_ADJUSTED"
          | "OUT_OF_STOCK"
          | "UNAVAILABLE";
      }>
    ) => {
      const serverMap = new Map(serverItems.map((s) => [s.variantId, s]));
      setItems((prev) =>
        prev
          .map((item) => {
            const sv = serverMap.get(item.variantId);
            if (!sv) return item;
            if (sv.status === "UNAVAILABLE") {
              return null;
            }
            return {
              ...item,
              unitPricePesewas:
                sv.unitPricePesewas > 0
                  ? sv.unitPricePesewas
                  : item.unitPricePesewas,
              maxStock: sv.availableStock,
              quantity:
                sv.status === "OUT_OF_STOCK"
                  ? item.quantity
                  : Math.max(1, sv.adjustedQuantity),
            };
          })
          .filter((x): x is LocalCartItem => x !== null)
      );
    },
    []
  );

  const totalQuantity = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items]
  );

  const estimatedSubtotalPesewas = useMemo(
    () =>
      items.reduce(
        (sum, i) =>
          i.maxStock > 0 ? sum + i.unitPricePesewas * i.quantity : sum,
        0
      ),
    [items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      hydrated,
      totalQuantity,
      estimatedSubtotalPesewas,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      syncFromServerValidation,
    }),
    [
      items,
      hydrated,
      totalQuantity,
      estimatedSubtotalPesewas,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      syncFromServerValidation,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider.");
  }
  return ctx;
}

