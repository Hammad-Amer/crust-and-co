import Link from "next/link";
import type { ReactNode } from "react";

/** Page frame for the order route: cream page and a slim "← Menu" bar. Shared with not-found. */
export function OrderShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-cream text-espresso">
      <header className="sticky top-0 z-30 bg-cream">
        <div className="mx-auto flex h-12 max-w-3xl items-center px-2">
          <Link
            href="/"
            className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 font-body text-[0.9375rem] font-medium text-espresso hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato"
          >
            <span aria-hidden>←</span> Menu
          </Link>
        </div>
      </header>
      {children}
    </div>
  );
}
