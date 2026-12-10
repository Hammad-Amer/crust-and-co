"use client";

import Link from "next/link";
import { useEffect, useId, useRef, type KeyboardEvent, type RefObject } from "react";
import { AnimatePresence, motion, useReducedMotion, type Transition } from "motion/react";
import FoodImage from "@/components/FoodImage";

const SLIDE: Transition = { type: "spring", stiffness: 380, damping: 36 };
const FADE: Transition = { duration: 0.2 };
const INSTANT: Transition = { duration: 0 };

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
  // While open: lock page scroll and listen for Esc. On close, focus returns to the trigger right away,
  // not after the exit animation. (The trigger comes from the caller: by the time this effect runs, the
  // sheet's own mount effect has already moved focus inside it.)
  useEffect(() => {
    if (!open) return;
    // Set by the caller's click handler before `open` flips, so it's already the wings button here.
    const trigger = returnFocusTo.current;
    const html = document.documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = "hidden";
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      html.style.overflow = overflow;
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [open, onClose, returnFocusTo]);

  return <AnimatePresence>{open && <Sheet onClose={onClose} />}</AnimatePresence>;
}

function Sheet({ onClose }: { onClose: () => void }) {
  const reduce = useReducedMotion() ?? false;
  const t = (normal: Transition): Transition => (reduce ? INSTANT : normal);
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const firstAction = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    firstAction.current?.focus({ preventScroll: true });
  }, []);

  // Keep Tab and Shift+Tab inside the dialog.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab" || !panel.current) return;
    const items = panel.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
      <motion.div
        aria-hidden
        className="absolute inset-0 bg-espresso/45"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={t(FADE)}
        onClick={onClose}
      />
      <motion.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={onKeyDown}
        className="relative w-full max-w-md rounded-t-[1.75rem] bg-cream px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-3 shadow-[0_-18px_40px_-24px_rgb(42_26_18/0.6)] md:rounded-[1.75rem] md:pb-7 md:pt-6"
        initial={reduce ? { opacity: 0 } : { y: "100%" }}
        animate={reduce ? { opacity: 1 } : { y: 0 }}
        exit={reduce ? { opacity: 0 } : { y: "100%" }}
        transition={t(SLIDE)}
      >
        <div aria-hidden className="mx-auto mb-2 h-1 w-10 rounded-full bg-espresso/20 md:hidden" />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 grid size-11 place-items-center rounded-full text-espresso/70 hover:bg-surface hover:text-espresso focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato"
        >
          <svg aria-hidden viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth={1.8} strokeLinecap="round">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>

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
      </motion.div>
    </div>
  );
}
