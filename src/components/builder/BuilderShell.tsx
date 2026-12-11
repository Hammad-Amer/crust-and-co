"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import CartButton from "@/components/CartButton";
import DealBadge from "./DealBadge";
import StickyBar from "./StickyBar";

interface BuilderShellProps {
  preview: ReactNode;
  children: ReactNode;
  totalCents: number;
  discountCents: number;
  ctaLabel: string;
  onAdd: () => void;
  dealTitle?: string;
  ctaDisabled?: boolean;
  /** Round top-down plate behind the preview (pizza). Off: the preview fills the square stage itself. */
  plate?: boolean;
}

/**
 * Builder page frame. Mobile: slim top bar, the preview pinned under it (~45% of the screen with the bar),
 * options scrolling beneath, and a sticky total + CTA. From 1024 px the preview moves to a pinned left column.
 */
export default function BuilderShell({
  preview,
  children,
  totalCents,
  discountCents,
  ctaLabel,
  onAdd,
  dealTitle,
  ctaDisabled,
  plate = true,
}: BuilderShellProps) {
  return (
    <div className="flex min-h-svh flex-col bg-cream text-espresso">
      <header className="sticky top-0 z-30 bg-cream">
        <div className="mx-auto flex h-12 max-w-6xl items-center justify-between px-2 lg:px-5">
          <Link
            href="/"
            className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 font-body text-[0.9375rem] font-medium text-espresso hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato"
          >
            <span aria-hidden>←</span> Menu
          </Link>
          <CartButton />
        </div>
      </header>

      <div className="mx-auto w-full max-w-6xl flex-1 lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-12 lg:px-5">
        <div className="sticky top-12 z-20 bg-cream lg:h-[calc(100svh-3rem-5rem)] lg:self-start">
          <div className="relative flex h-[40svh] items-center justify-center lg:h-full">
            <div className="relative aspect-square w-[min(92vw,37svh)] lg:w-[min(100%,calc(100svh-12rem),38rem)]">
              {plate ? (
                <>
                  {/* The plate stays put, so a size change reads as the pizza growing on it. */}
                  <div
                    aria-hidden
                    className="absolute inset-0 rounded-full bg-surface shadow-[inset_0_0_0_1px_rgb(42_26_18/0.06),inset_0_-14px_30px_-18px_rgb(42_26_18/0.35)]"
                  />
                  <div className="absolute inset-[3.5%]">{preview}</div>
                </>
              ) : (
                <div className="absolute inset-0">{preview}</div>
              )}
            </div>
            {dealTitle && discountCents > 0 && (
              <div className="absolute left-4 top-2 lg:left-0 lg:top-4">
                <DealBadge title={dealTitle} savingsCents={discountCents} />
              </div>
            )}
          </div>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-full h-5 bg-gradient-to-b from-cream to-transparent lg:hidden"
          />
        </div>

        <main id="main" className="relative px-5 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-3 lg:pt-6">{children}</main>
      </div>

      <StickyBar
        totalCents={totalCents}
        discountCents={discountCents}
        ctaLabel={ctaLabel}
        onAdd={onAdd}
        disabled={ctaDisabled}
      />
    </div>
  );
}
