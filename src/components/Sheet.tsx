"use client";

import { useEffect, useRef, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { AnimatePresence, m, useReducedMotion, type Transition } from "motion/react";
import MotionProvider from "@/components/motion/MotionProvider";
import { useMediaQuery } from "@/components/useMediaQuery";

const SLIDE: Transition = { type: "spring", stiffness: 380, damping: 36 };
const FADE: Transition = { duration: 0.2 };
const INSTANT: Transition = { duration: 0 };

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Page scroll lock shared by every open sheet: the first lock saves the page's overflow, the last unlock
 * restores it, so sheets that open or close in any order never leave the page locked (or unlocked).
 */
let scrollLocks = 0;
let savedOverflow = "";

function lockScroll(): () => void {
  const html = document.documentElement;
  if (scrollLocks++ === 0) {
    savedOverflow = html.style.overflow;
    html.style.overflow = "hidden";
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--scrollLocks === 0) html.style.overflow = savedOverflow;
  };
}

/** Where the panel sits: a bottom sheet (a centred card from 768 px), or a bottom sheet that becomes a right panel from 768 px. */
export type SheetSide = "bottom" | "responsive-right";

const LAYOUT: Record<SheetSide, { frame: string; panel: string }> = {
  bottom: {
    frame: "items-end justify-center md:items-center md:p-6",
    panel: "w-full max-w-md rounded-t-[1.75rem] shadow-[0_-18px_40px_-24px_rgb(42_26_18/0.6)] md:rounded-[1.75rem]",
  },
  "responsive-right": {
    frame: "items-end md:items-stretch md:justify-end",
    panel:
      "flex max-h-[min(88svh,48rem)] w-full flex-col rounded-t-[1.75rem] shadow-[0_-18px_40px_-24px_rgb(42_26_18/0.6)] md:max-h-none md:w-[min(27rem,100%)] md:rounded-none md:rounded-l-[1.75rem] md:shadow-[-18px_0_40px_-24px_rgb(42_26_18/0.6)]",
  },
};

interface SheetProps {
  open: boolean;
  onClose: () => void;
  /** The control that opened the sheet: focus goes back to it on close. Set it before `open` flips. */
  returnFocusTo: RefObject<HTMLElement | null>;
  /** Id of the element that names the dialog. */
  labelledBy: string;
  side?: SheetSide;
  /** Receives focus when the sheet opens; defaults to the first focusable element inside. */
  initialFocus?: RefObject<HTMLElement | null>;
  /** Extra panel classes (padding). */
  className?: string;
  children: ReactNode;
}

/**
 * Modal sheet. Focus moves in on open, Tab and Shift+Tab stay inside, and focus returns to the trigger on close;
 * Esc, the backdrop and the × button close it, and page scroll is locked while it's open. It slides in
 * (transform only) and just fades with reduced motion. Children mount only while open.
 */
export default function Sheet({ open, onClose, returnFocusTo, ...panel }: SheetProps) {
  // While open: lock page scroll and listen for Esc. On close, focus returns to the trigger right away,
  // not after the exit animation. The trigger comes from the caller: by the time this effect runs, the
  // panel's own mount effect (a child effect, so it runs first) has already moved focus inside it.
  useEffect(() => {
    if (!open) return;
    const trigger = returnFocusTo.current;
    const unlockScroll = lockScroll();
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      unlockScroll();
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [open, onClose, returnFocusTo]);

  return (
    <MotionProvider>
      <AnimatePresence>{open && <Panel onClose={onClose} {...panel} />}</AnimatePresence>
    </MotionProvider>
  );
}

function Panel({
  onClose,
  labelledBy,
  side = "bottom",
  initialFocus,
  className = "",
  children,
}: Omit<SheetProps, "open" | "returnFocusTo">) {
  const reduce = useReducedMotion() ?? false;
  const t = (normal: Transition): Transition => (reduce ? INSTANT : normal);
  // Mounted only after a user action, so this already reads the real viewport.
  const wide = useMediaQuery("(min-width: 768px)");
  const offscreen = side === "responsive-right" && wide ? { x: "100%" } : { y: "100%" };
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const target = initialFocus?.current ?? panel.current?.querySelector<HTMLElement>(FOCUSABLE) ?? panel.current;
    target?.focus({ preventScroll: true });
  }, [initialFocus]);

  // Keep Tab and Shift+Tab inside the dialog (also when focus sits on the panel itself or a heading).
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab" || !panel.current) return;
    const items = Array.from(panel.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const current = document.activeElement as HTMLElement | null;
    const inList = current ? items.includes(current) : false;
    if (e.shiftKey && (current === first || (!inList && current === panel.current))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && current === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div className={`fixed inset-0 z-50 flex ${LAYOUT[side].frame}`}>
      <m.div
        aria-hidden
        className="absolute inset-0 bg-espresso/45"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={t(FADE)}
        onClick={onClose}
      />
      <m.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className={`relative bg-cream outline-none ${LAYOUT[side].panel} ${className}`}
        initial={reduce ? { opacity: 0 } : offscreen}
        animate={reduce ? { opacity: 1 } : { x: 0, y: 0 }}
        exit={reduce ? { opacity: 0 } : offscreen}
        transition={t(SLIDE)}
      >
        <div aria-hidden className="mx-auto mb-2 h-1 w-10 shrink-0 rounded-full bg-espresso/20 md:hidden" />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-10 grid size-11 place-items-center rounded-full text-espresso/70 hover:bg-surface hover:text-espresso focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato"
        >
          <svg aria-hidden viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth={1.8} strokeLinecap="round">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
        {children}
      </m.div>
    </div>
  );
}
