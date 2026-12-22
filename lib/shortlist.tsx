"use client";

import React, { createContext, useContext, useState } from "react";
import { toast } from "sonner";
import type { Product } from "@/lib/types";

export interface ShortlistItem {
  productId: string;
  sku: string;
  name: string;
  slug: string;
  image: string;
  categorySlug: string;
  quantity: number;
}

interface ShortlistContextValue {
  items: ShortlistItem[];
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  addItem: (product: Product) => void;
  removeItem: (productId: string) => void;
  updateQty: (productId: string, quantity: number) => void;
  clear: () => void;
  hasItem: (productId: string) => boolean;
}

const ShortlistContext = createContext<ShortlistContextValue | null>(null);

export function ShortlistProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ShortlistItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const addItem = (product: Product) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        toast.info(`${product.sku} quantity updated in Quote Shortlist`);
        return prev.map((i) =>
          i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      toast.success(`Added ${product.sku} to Quote Shortlist`, {
        action: {
          label: "View",
          onClick: () => setDrawerOpen(true),
        },
      });
      return [
        ...prev,
        {
          productId: product.id,
          sku: product.sku,
          name: product.name,
          slug: product.slug,
          image: product.images[0] || "/images/sterile-storage-hero.jpg",
          categorySlug: product.categorySlug,
          quantity: 1,
        },
      ];
    });
  };

  const removeItem = (productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  };

  const updateQty = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(productId);
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, quantity } : i))
    );
  };

  const clear = () => setItems([]);
  const hasItem = (productId: string) =>
    items.some((i) => i.productId === productId);

  return (
    <ShortlistContext.Provider
      value={{
        items,
        drawerOpen,
        setDrawerOpen,
        addItem,
        removeItem,
        updateQty,
        clear,
        hasItem,
      }}
    >
      {children}
    </ShortlistContext.Provider>
  );
}

export function useShortlist() {
  const ctx = useContext(ShortlistContext);
  if (!ctx) {
    throw new Error("useShortlist must be used inside <ShortlistProvider>");
  }
  return ctx;
}
