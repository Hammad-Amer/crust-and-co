"use client";

import Link from "next/link";
import { useCallback, useRef } from "react";
import { CartEmpty, CartList, CartSkeleton } from "@/components/cart/CartList";
import CartSummary from "@/components/cart/CartSummary";
import { cartCount, useCart, useCartHydrated } from "@/store/cart";

/** Full-page cart: the same lines as the drawer, with the totals beside them from 1024 px. */
export default function CartPage() {
  const hydrated = useCartHydrated();
  const count = useCart((s) => cartCount(s.items));
  const heading = useRef<HTMLHeadingElement>(null);
  const focusHeading = useCallback(() => heading.current?.focus({ preventScroll: true }), []);
  const filled = hydrated && count > 0;

  return (
    <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-5 pb-[calc(2.5rem+env(safe-area-inset-bottom))] pt-2 lg:px-8 lg:pt-6">
      <h1
        ref={heading}
        tabIndex={-1}
        className="font-display text-[2.25rem] italic leading-tight text-espresso outline-none md:text-[2.75rem]"
      >
        Your cart
      </h1>
      <p className="h-5 font-body text-sm tabular-nums text-espresso/65">
        {filled ? `${count} ${count === 1 ? "item" : "items"}` : ""}
      </p>

      <div className="mt-3 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-14">
        {/* Names the list, and keeps the heading levels in order (h1, then the lines' h3s under an h2). */}
        <section aria-labelledby="cart-items">
          <h2 id="cart-items" className="sr-only">
            Items
          </h2>
          {!hydrated ? <CartSkeleton /> : count === 0 ? <CartEmpty /> : <CartList onRemoved={focusHeading} />}
        </section>

        {filled && (
          <aside
            aria-label="Order total"
            className="mt-4 rounded-[1.75rem] bg-surface/55 p-5 lg:sticky lg:top-16 lg:mt-4 lg:p-6"
          >
            <CartSummary fulfilment="pickup" />
            <Link
              href="/checkout"
              className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-full bg-tomato px-6 font-body text-base font-semibold text-cream shadow-[0_10px_24px_-12px_rgb(200_54_31/0.9)] transition-colors hover:bg-[#b02f1b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-espresso motion-reduce:transition-none"
            >
              Checkout
            </Link>
            <p className="mt-3 text-center font-body text-[0.8125rem] text-espresso/65">
              Choose pickup or delivery at checkout.
            </p>
          </aside>
        )}
      </div>
    </main>
  );
}
