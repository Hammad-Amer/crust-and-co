"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export interface ToastMessage {
  /** Changes for every new toast, so a repeated message restarts the timer. */
  id: number;
  message: string;
  action?: { href: string; label: string };
}

const DISMISS_MS = 2500;

/** Small polite toast above the sticky bar. Auto-dismisses after ~2.5 s. */
export default function Toast({ toast, onDone }: { toast: ToastMessage | null; onDone: () => void }) {
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onDone, DISMISS_MS);
    return () => clearTimeout(timer);
  }, [toast, onDone]);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-5 lg:justify-end lg:pr-[max(1.25rem,calc((100vw-72rem)/2+1.25rem))]"
    >
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: 8 }}
            transition={{ duration: reduce ? 0 : 0.2 }}
            className={`pointer-events-auto flex items-center gap-4 rounded-full bg-espresso py-2.5 pl-5 ${toast.action ? "pr-2.5" : "pr-5"} font-body text-[0.9375rem] text-cream shadow-[0_14px_30px_-14px_rgb(42_26_18/0.7)]`}
          >
            <span>{toast.message}</span>
            {toast.action && (
              <Link
                href={toast.action.href}
                className="rounded-full bg-cream/12 px-3.5 py-1.5 font-medium underline-offset-2 hover:bg-cream/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
              >
                {toast.action.label}
              </Link>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
