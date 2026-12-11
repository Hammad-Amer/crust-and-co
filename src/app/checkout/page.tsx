import type { Metadata } from "next";
import Link from "next/link";
import MotionProvider from "@/components/motion/MotionProvider";
import CheckoutPage from "./CheckoutPage";

export const metadata: Metadata = {
  title: "Checkout | Crust & Co.",
  description: "Your name, your number, pickup or delivery. Place a test order; no payment is taken.",
};

/** Static shell: the header prerenders; the form loads with the saved cart on the client. */
export default function Checkout() {
  return (
    <div className="flex min-h-svh flex-col bg-cream text-espresso">
      <header className="sticky top-0 z-30 bg-cream">
        <div className="mx-auto flex h-12 max-w-5xl items-center px-2 lg:px-5">
          <Link
            href="/cart"
            className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 font-body text-[0.9375rem] font-medium text-espresso hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato"
          >
            <span aria-hidden>←</span> Cart
          </Link>
        </div>
      </header>
      <MotionProvider>
        <CheckoutPage />
      </MotionProvider>
    </div>
  );
}
