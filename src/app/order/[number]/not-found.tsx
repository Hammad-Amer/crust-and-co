import Link from "next/link";
import { OrderShell } from "./OrderShell";

/** Unknown or malformed order number. */
export default function OrderNotFound() {
  return (
    <OrderShell>
      <main id="main" className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center px-5 pb-12 pt-10 text-center">
        <div
          aria-hidden
          className="grid size-28 place-items-center rounded-full bg-surface shadow-[inset_0_0_0_1px_rgb(42_26_18/0.06),inset_0_-12px_26px_-16px_rgb(42_26_18/0.35)]"
        >
          <div className="size-18 rounded-full shadow-[inset_0_2px_6px_rgb(42_26_18/0.12)]" />
        </div>
        <h1 className="mt-6 font-display text-[2rem] italic leading-tight text-espresso">
          We couldn&apos;t find that order
        </h1>
        <p className="mt-2 max-w-[34ch] font-body text-[0.9375rem] leading-relaxed text-espresso/70">
          Check the order number in the link. It looks like CC-1234.
        </p>
        <Link
          href="/"
          className="mt-7 inline-flex h-12 items-center justify-center rounded-full bg-tomato px-8 font-body text-base font-semibold text-cream shadow-[0_10px_24px_-12px_rgb(200_54_31/0.9)] transition-colors hover:bg-[#b02f1b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-espresso motion-reduce:transition-none"
        >
          Back to menu
        </Link>
      </main>
    </OrderShell>
  );
}
