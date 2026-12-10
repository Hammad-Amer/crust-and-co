"use client";

import Link from "next/link";
import { useCallback, useId, useRef } from "react";
import { motion } from "motion/react";
import Sheet from "@/components/Sheet";
import { cartCount, useCart } from "@/store/cart";
import { cartTrigger } from "@/store/ui";
import { CartEmpty, CartList, CartSkeleton } from "./CartList";
import CartSummary from "./CartSummary";

/**
 * The cart as a modal drawer: a bottom sheet on phones, a right-hand panel from 768 px. Lines, pickup totals
 * and Checkout. Following any link inside closes it. Loaded on demand by CartDrawerHost.
 */
export default function CartDrawer({
  open,
  onClose,
  hydrated,
}: {
  open: boolean;
  onClose: () => void;
  /** Whether the saved cart has loaded: until then a skeleton shows, never the empty state. */
  hydrated: boolean;
}) {
  const titleId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const count = useCart((s) => cartCount(s.items));
  const focusHeading = useCallback(() => heading.current?.focus({ preventScroll: true }), []);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      returnFocusTo={cartTrigger}
      labelledBy={titleId}
      side="responsive-right"
      initialFocus={heading}
      className="pt-3 md:pt-0"
    >
      <header className="shrink-0 px-6 pb-1 pr-16 md:pt-4">
        <h2
          ref={heading}
          id={titleId}
          tabIndex={-1}
          className="font-display text-[1.75rem] italic leading-tight text-espresso outline-none"
        >
          Your cart
        </h2>
        <p className="h-5 font-body text-sm tabular-nums text-espresso/65">
          {hydrated && count > 0 ? `${count} ${count === 1 ? "item" : "items"}` : ""}
        </p>
      </header>

      <motion.div layoutScroll className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6">
        {!hydrated ? (
          <CartSkeleton />
        ) : count === 0 ? (
          <CartEmpty onNavigate={onClose} />
        ) : (
          <CartList onEdit={onClose} onRemoved={focusHeading} />
        )}
      </motion.div>

      {hydrated && count > 0 && (
        <footer className="shrink-0 border-t border-espresso/10 px-6 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 md:pb-6">
          <CartSummary fulfilment="pickup" />
          <Link
            href="/checkout"
            onClick={onClose}
            className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-full bg-tomato px-6 font-body text-base font-semibold text-cream shadow-[0_10px_24px_-12px_rgb(200_54_31/0.9)] transition-colors hover:bg-[#b02f1b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-espresso motion-reduce:transition-none"
          >
            Checkout
          </Link>
        </footer>
      )}
    </Sheet>
  );
}
