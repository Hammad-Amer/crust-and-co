"use client";

import Link from "next/link";
import type { MouseEvent } from "react";
import { preloadCartDrawer } from "@/components/cart/CartDrawerHost";
import { cartCount, useCart, useCartHydrated } from "@/store/cart";
import { useUI } from "@/store/ui";

/**
 * Header cart icon with item count. Opens the cart drawer; it is still a link to /cart, so a modified click
 * (new tab) and the no-JS case land on the cart page.
 */
export default function CartButton() {
  const hydrated = useCartHydrated();
  const count = useCart((s) => cartCount(s.items));
  const openCart = useUI((s) => s.openCart);
  const shown = hydrated ? count : 0;

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    // The link itself, recorded before the drawer mounts, so focus can return to it on close.
    openCart(e.currentTarget);
  };

  return (
    <Link
      href="/cart"
      prefetch={false}
      onClick={onClick}
      onPointerEnter={preloadCartDrawer}
      onFocus={preloadCartDrawer}
      onTouchStart={preloadCartDrawer}
      aria-haspopup="dialog"
      aria-label={shown > 0 ? `Cart, ${shown} ${shown === 1 ? "item" : "items"}` : "Cart"}
      className="relative grid size-11 place-items-center rounded-full text-espresso transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato motion-reduce:transition-none"
    >
      <svg aria-hidden viewBox="0 0 24 24" className="size-6 fill-none stroke-current" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 8h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9L5 8Z" />
        <path d="M9 10.5V7a3 3 0 0 1 6 0v3.5" />
      </svg>
      {shown > 0 && (
        <span className="absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-tomato px-1 font-body text-[0.6875rem] font-semibold tabular-nums leading-none text-cream">
          {shown > 99 ? "99+" : shown}
        </span>
      )}
    </Link>
  );
}
