"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion, type Transition } from "motion/react";
import { cartLines, useCart } from "@/store/cart";
import CartLine from "./CartLine";

const LEAVE: Transition = { duration: 0.22, ease: "easeIn" };
const SHIFT: Transition = { type: "spring", stiffness: 420, damping: 38 };
const INSTANT: Transition = { duration: 0 };

/**
 * The cart's lines. A removed line slides out (transform/opacity) while the rest close the gap with a
 * transform-based layout shift; with reduced motion it simply goes. Render only once the cart has hydrated.
 */
export function CartList({
  onEdit,
  onRemoved,
}: {
  onEdit?: () => void;
  /** Called after a line is removed: its buttons are gone, so the caller moves focus somewhere stable. */
  onRemoved: () => void;
}) {
  const items = useCart((s) => s.items);
  const remove = useCart((s) => s.remove);
  const reduce = useReducedMotion() ?? false;
  const lines = cartLines(items);

  const onRemove = (id: string) => {
    remove(id);
    onRemoved();
  };

  return (
    <ul className="relative divide-y divide-espresso/10">
      <AnimatePresence initial={false} mode="popLayout">
        {lines.map((line) => (
          <motion.li
            key={line.id}
            layout={reduce ? false : "position"}
            exit={{ opacity: 0, x: reduce ? 0 : 40 }}
            transition={reduce ? INSTANT : { layout: SHIFT, opacity: LEAVE, x: LEAVE }}
            className="bg-cream"
          >
            <CartLine line={line} onEdit={onEdit} onRemove={onRemove} />
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}

/** Nothing in the cart yet: an empty plate and the two builders. */
export function CartEmpty({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex flex-col items-center px-2 py-8 text-center">
      <div
        aria-hidden
        className="grid size-28 place-items-center rounded-full bg-surface shadow-[inset_0_0_0_1px_rgb(42_26_18/0.06),inset_0_-12px_26px_-16px_rgb(42_26_18/0.35)]"
      >
        <div className="size-18 rounded-full shadow-[inset_0_2px_6px_rgb(42_26_18/0.12)]" />
      </div>
      <p className="mt-5 font-display text-[1.625rem] italic leading-tight text-espresso">Your cart is empty</p>
      <p className="mt-1.5 max-w-[30ch] font-body text-[0.9375rem] text-espresso/70">
        Build a pizza or a burger and it lands here, ready to order.
      </p>
      <div className="mt-6 grid w-full max-w-sm grid-cols-2 gap-3">
        <Link
          href="/pizza"
          onClick={onNavigate}
          className="inline-flex h-12 items-center justify-center rounded-full bg-tomato px-4 font-body text-base font-semibold text-cream hover:bg-[#b02f1b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-espresso"
        >
          Build a pizza
        </Link>
        <Link
          href="/burger"
          onClick={onNavigate}
          className="inline-flex h-12 items-center justify-center rounded-full bg-espresso px-4 font-body text-base font-semibold text-cream hover:bg-espresso/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato"
        >
          Build a burger
        </Link>
      </div>
    </div>
  );
}

/** Neutral placeholder while the saved cart loads: no count and no "empty" message. */
export function CartSkeleton() {
  return (
    <div aria-busy="true" className="divide-y divide-espresso/10">
      <span className="sr-only">Loading your cart</span>
      {[0, 1].map((i) => (
        <div key={i} aria-hidden className="flex gap-3.5 py-4">
          <div className="size-16 shrink-0 rounded-[1.125rem] bg-surface" />
          <div className="flex-1 pt-1">
            <div className="h-4 w-2/5 rounded-full bg-surface" />
            <div className="mt-2.5 h-3 w-4/5 rounded-full bg-surface/80" />
            <div className="mt-5 h-11 w-32 rounded-full bg-surface/70" />
          </div>
        </div>
      ))}
    </div>
  );
}
