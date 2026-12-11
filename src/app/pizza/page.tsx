import type { Metadata } from "next";
import { Suspense } from "react";
import FoodImage from "@/components/FoodImage";
import { SIZE_SCALE } from "@/lib/catalog";
import PizzaBuilder from "./PizzaBuilder";

export const metadata: Metadata = {
  title: "Build your pizza | Crust & Co.",
  description: "Pick a size, crust, sauce, cheese and toppings, and watch your pizza come together.",
};

/** The static shell renders the plate and the plain crust; the builder streams in once searchParams resolve. */
export default function PizzaPage({ searchParams }: PageProps<"/pizza">) {
  return (
    <Suspense fallback={<BuilderFallback />}>
      <Builder searchParams={searchParams} />
    </Suspense>
  );
}

async function Builder({ searchParams }: { searchParams: PageProps<"/pizza">["searchParams"] }) {
  const raw = await searchParams;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string") params.append(key, value);
    else value?.forEach((v) => params.append(key, v));
  }
  const search = params.toString();
  // Keyed by the URL the server saw: a fresh navigation (e.g. a deal banner) starts a new build,
  // while the builder's own replaceState URL updates never reach the server.
  return <PizzaBuilder key={search} search={search} />;
}

function BuilderFallback() {
  return (
    <div className="flex min-h-svh flex-col bg-cream" aria-busy="true">
      <div className="h-12" />
      <div className="mx-auto w-full max-w-6xl lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-12 lg:px-5">
        <div className="flex h-[40svh] items-center justify-center lg:h-[calc(100svh-3rem-5rem)]">
          <div className="relative aspect-square w-[min(92vw,37svh)] lg:w-[min(100%,calc(100svh-12rem),38rem)]">
            <div className="absolute inset-0 rounded-full bg-surface" />
            <div className="absolute inset-[3.5%]" style={{ transform: `scale(${SIZE_SCALE.M})` }}>
              <FoodImage name="crust-classic" sizes="(min-width: 1024px) 640px, 92vw" priority className="h-full w-full" />
            </div>
          </div>
        </div>
        <main id="main" className="px-5 pt-3 lg:pt-6">
          <p className="font-display text-[2rem] italic leading-tight text-espresso">Build your pizza</p>
        </main>
      </div>
    </div>
  );
}
