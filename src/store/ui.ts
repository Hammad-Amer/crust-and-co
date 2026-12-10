import { create } from "zustand";

interface UIState {
  cartOpen: boolean;
  /** `trigger` is the control that opened the drawer: focus returns to it when the drawer closes. */
  openCart(trigger?: HTMLElement | null): void;
  closeCart(): void;
}

/**
 * The element that opened the cart drawer. Kept outside the store state (it is not UI to render) and set
 * before `cartOpen` flips, so the drawer's close effect can already see it when it first runs.
 */
export const cartTrigger: { current: HTMLElement | null } = { current: null };

/** Transient UI state shared across pages (not persisted). */
export const useUI = create<UIState>()((set) => ({
  cartOpen: false,
  openCart: (trigger) => {
    cartTrigger.current = trigger ?? null;
    set({ cartOpen: true });
  },
  closeCart: () => set({ cartOpen: false }),
}));
