"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { formatPrice } from "@/lib/pricing";

interface StickyBarProps {
  totalCents: number;
  discountCents: number;
  ctaLabel: string;
  onAdd: () => void;
  disabled?: boolean;
}

export default function StickyBar({ totalCents, discountCents, ctaLabel, onAdd, disabled }: StickyBarProps) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-espresso/10 bg-cream/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-5 py-3 lg:justify-end">
        <div className="min-w-0 font-body lg:text-right">
          <p className="text-xs text-espresso/70">
            Total
            {discountCents > 0 && (
              <s className="ml-2 tabular-nums">{formatPrice(totalCents + discountCents)}</s>
            )}
          </p>
          <p className="font-display text-2xl italic leading-tight tabular-nums text-espresso">
            <AnimatedPrice cents={totalCents} />
          </p>
          <p aria-live="polite" className="sr-only">
            Total {formatPrice(totalCents)}
          </p>
        </div>
        <button
          type="button"
          onClick={onAdd}
          disabled={disabled}
          className="ml-auto h-12 shrink-0 rounded-full bg-tomato px-6 font-body text-base font-semibold text-cream shadow-[0_10px_24px_-12px_rgb(200_54_31/0.9)] transition-[transform,background-color] duration-150 hover:bg-[#b02f1b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-espresso active:scale-[0.97] disabled:cursor-wait disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100 lg:ml-0"
        >
          {ctaLabel}
        </button>
      </div>
    </div>
  );
}

const COUNT_MS = 350;
/** Ease-out cubic: fast start, gentle landing. */
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/**
 * Counts from the previous total to the new one over ~350 ms. Text is written imperatively so React never
 * fights the tween (a few lines of requestAnimationFrame rather than the animation library's `animate`).
 */
function AnimatedPrice({ cents }: { cents: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(cents);
  const [initial] = useState(cents);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    const from = prev.current;
    prev.current = cents;
    if (!el) return;
    if (reduce || from === cents) {
      el.textContent = formatPrice(cents);
      return;
    }
    let start: number | undefined;
    const tick = (now: number) => {
      start ??= now;
      const t = Math.min(1, (now - start) / COUNT_MS);
      el.textContent = formatPrice(Math.round(from + (cents - from) * easeOut(t)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    let frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      el.textContent = formatPrice(cents);
    };
  }, [cents, reduce]);

  return (
    <span ref={ref} aria-hidden>
      {formatPrice(initial)}
    </span>
  );
}
