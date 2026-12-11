import type { Metadata } from "next";
import Link from "next/link";
import MotionProvider from "@/components/motion/MotionProvider";
import CartPage from "./CartPage";

export const metadata: Metadata = {
  title: "Your cart | Crust & Co.",
  description: "Review your pizzas and burgers, change quantities or edit a build, then check out.",
};

/** Static shell: the header and title prerender; the lines load from the saved cart on the client. */
export default function Cart() {
  return (
    <div className="flex min-h-svh flex-col bg-cream text-espresso">
      <header className="sticky top-0 z-30 bg-cream">
        <div className="mx-auto flex h-12 max-w-5xl items-center px-2 lg:px-5">
          <Link
            href="/"
            className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 font-body text-[0.9375rem] font-medium text-espresso hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato"
          >
            <span aria-hidden>←</span> Menu
          </Link>
        </div>
      </header>
      <MotionProvider>
        <CartPage />
      </MotionProvider>
    </div>
  );
}
