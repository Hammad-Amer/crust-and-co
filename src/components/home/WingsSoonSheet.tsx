"use client";

import Link from "next/link";
import { useId, useRef, type RefObject } from "react";
import FoodImage from "@/components/FoodImage";
import Sheet from "@/components/Sheet";

/**
 * "Wings builder coming soon" bottom sheet (a centred card from 768 px). A modal dialog: focus moves in on open,
 * stays inside while open and returns to the trigger on close; Esc and the backdrop close it.
 */
export default function WingsSoonSheet({
  open,
  onClose,
  returnFocusTo,
}: {
  open: boolean;
  onClose: () => void;
  /** The button that opened the sheet: focus goes back to it on close (Esc, backdrop or ×). */
  returnFocusTo: RefObject<HTMLElement | null>;
}) {
  const titleId = useId();
  const firstAction = useRef<HTMLAnchorElement>(null);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      returnFocusTo={returnFocusTo}
      labelledBy={titleId}
      initialFocus={firstAction}
      className="px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-3 md:pb-7 md:pt-6"
    >
      <FoodImage name="hero-wings" sizes="16rem" className="mx-auto mt-3 block h-auto w-56" />
      <h2 id={titleId} className="mt-4 text-balance text-center font-display text-[1.625rem] italic leading-tight text-espresso">
        Wings builder coming soon — try a pizza or burger
      </h2>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <Link
          ref={firstAction}
          href="/pizza"
          className="inline-flex h-12 items-center justify-center rounded-full bg-tomato px-4 font-body text-base font-semibold text-cream hover:bg-[#b02f1b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-espresso"
        >
          Build a pizza
        </Link>
        <Link
          href="/burger"
          className="inline-flex h-12 items-center justify-center rounded-full bg-espresso px-4 font-body text-base font-semibold text-cream hover:bg-espresso/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato"
        >
          Build a burger
        </Link>
      </div>
    </Sheet>
  );
}
