import { useEffect, useState } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEALS, type DealId, type ItemConfig } from "@/lib/catalog";
import { linePrice } from "@/lib/pricing";
import { itemConfigSchema } from "@/lib/schemas";

export interface CartItem {
  id: string;
  config: ItemConfig;
  dealId?: DealId;
  quantity: number;
}

const MAX_QTY = 20;

interface CartState {
  items: CartItem[];
  add(config: ItemConfig, dealId?: DealId): string;
  update(id: string, config: ItemConfig, dealId?: DealId): void;
  setQty(id: string, q: number): void;
  remove(id: string): void;
  clear(): void;
}

/** Validates untrusted persisted data; anything malformed is dropped. */
export function sanitizeItems(raw: unknown): CartItem[] {
  if (!Array.isArray(raw)) return [];
  const out: CartItem[] = [];
  for (const r of raw) {
    if (!r || typeof r !== "object") continue;
    const { id, config, dealId, quantity } = r as Record<string, unknown>;
    if (typeof id !== "string" || !id) continue;
    if (typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY) continue;
    const parsed = itemConfigSchema.safeParse(config);
    if (!parsed.success) continue;
    if (dealId !== undefined && !(typeof dealId === "string" && Object.prototype.hasOwnProperty.call(DEALS, dealId))) continue;
    const item: CartItem = { id, config: parsed.data, quantity };
    if (dealId !== undefined) item.dealId = dealId as DealId;
    out.push(item);
  }
  return out;
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      add: (config, dealId) => {
        const id = crypto.randomUUID();
        set((s) => ({ items: [...s.items, { id, config, dealId, quantity: 1 }] }));
        return id;
      },
      update: (id, config, dealId) =>
        set((s) => ({ items: s.items.map((i) => (i.id === id ? { ...i, config, dealId } : i)) })),
      setQty: (id, q) =>
        set((s) => {
          const qty = Math.min(MAX_QTY, Math.floor(q));
          return {
            items: qty < 1 || !Number.isFinite(qty)
              ? s.items.filter((i) => i.id !== id)
              : s.items.map((i) => (i.id === id ? { ...i, quantity: qty } : i)),
          };
        }),
      remove: (id) => set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
      clear: () => set({ items: [] }),
    }),
    {
      name: "cc-cart",
      version: 1,
      skipHydration: true,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ items: s.items }),
      merge: (persisted, current) => ({
        ...current,
        items: sanitizeItems((persisted as { items?: unknown } | null)?.items),
      }),
    },
  ),
);

let rehydrateStarted = false;

/**
 * Rehydrates the persisted cart once on the client and reports when it is done.
 * Returns false during SSR and the first client render, so markup matches.
 */
export function useCartHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    const unsub = useCart.persist.onFinishHydration(() => setHydrated(true));
    if (!rehydrateStarted) {
      rehydrateStarted = true;
      void useCart.persist.rehydrate();
    }
    if (useCart.persist.hasHydrated()) setHydrated(true);
    return unsub;
  }, []);
  return hydrated;
}

export function cartLines(items: CartItem[]) {
  return items.map((i) => ({ ...i, ...linePrice(i.config, i.dealId) }));
}

export function cartCount(items: CartItem[]): number {
  return items.reduce((n, i) => n + i.quantity, 0);
}
