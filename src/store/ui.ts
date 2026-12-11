import { create } from "zustand";

interface UIState {
  cartOpen: boolean;
  /** Set on the first sign of intent (or the first open): from then on the drawer stays mounted, closed or open. */
  cartWarm: boolean;
  /** `trigger` is the control that opened the drawer: focus returns to it when the drawer closes. */
  openCart(trigger?: HTMLElement | null): void;
  closeCart(): void;
  /** Mounts the (closed) drawer ahead of a click, so its lazy code is loaded by the time it opens. */
  warmCart(): void;
}

/**
 * The element that opened the cart drawer. Kept outside the store state (it is not UI to render) and set
 * before `cartOpen` flips, so the drawer's close effect can already see it when it first runs.
 */
export const cartTrigger: { current: HTMLElement | null } = { current: null };

/** Transient UI state shared across pages (not persisted). */
export const useUI = create<UIState>()((set, get) => ({
  cartOpen: false,
  cartWarm: false,
  openCart: (trigger) => {
    cartTrigger.current = trigger ?? null;
    set({ cartOpen: true, cartWarm: true });
  },
  closeCart: () => {
    if (get().cartOpen) set({ cartOpen: false });
  },
  warmCart: () => {
    if (!get().cartWarm) set({ cartWarm: true });
  },
}));
