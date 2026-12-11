import type { Metadata } from "next";
import { Fraunces, DM_Sans } from "next/font/google";
import { Suspense } from "react";
import CartDrawerHost from "@/components/cart/CartDrawerHost";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const dmSans = DM_Sans({
  variable: "--font-body",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Crust & Co. — Build it your way",
  description: "Build your own pizza, your way.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${dmSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-full focus:bg-espresso focus:px-5 focus:py-3 focus:font-body focus:text-base focus:font-semibold focus:text-cream focus:outline-2 focus:outline-offset-2 focus:outline-tomato"
        >
          Skip to content
        </a>
        {children}
        {/* usePathname inside: a boundary keeps future routes with request-time params from blocking the shell. */}
        <Suspense fallback={null}>
          <CartDrawerHost />
        </Suspense>
      </body>
    </html>
  );
}
