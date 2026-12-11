import type { Metadata } from "next";
import CartButton from "@/components/CartButton";
import HeroSlider from "@/components/home/HeroSlider";
import type { HeroSlideData } from "@/components/home/HeroSlide";
import HowItWorks from "@/components/home/HowItWorks";
import PromoBanner from "@/components/home/PromoBanner";
import { DEALS, DEFAULT_BURGER, DEFAULT_PIZZA, PIZZA_SIZES } from "@/lib/catalog";
import { formatPrice, priceOf } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Crust & Co. — Build it your way",
  description: "Build your own pizza or burger and watch it come together, topping by topping.",
};

/** Cheapest plain pizza: the smallest size with the default crust and nothing on it. */
const PIZZA_FROM = priceOf({ ...DEFAULT_PIZZA, size: PIZZA_SIZES[0].id });
const BURGER_FROM = priceOf(DEFAULT_BURGER);
const WINGS_FROM = 790;

const SLIDES: HeroSlideData[] = [
  {
    id: "pizza",
    kicker: "Made the way you like it",
    headline: "Your pizza, built slice by slice.",
    fromPrice: formatPrice(PIZZA_FROM),
    href: "/pizza",
    art: "hero-pizza",
    alt: "Pepperoni pizza with fresh basil, seen from above",
  },
  {
    id: "burger",
    kicker: "Stacked to order",
    headline: "Build the burger you're craving.",
    fromPrice: formatPrice(BURGER_FROM),
    href: "/burger",
    art: "hero-burger",
    alt: "Double cheeseburger with lettuce, tomato and red onion on a sesame bun",
  },
  {
    id: "wings",
    kicker: "Sauced your way",
    headline: "Wings, your heat, your dips.",
    fromPrice: formatPrice(WINGS_FROM),
    art: "hero-wings",
    alt: "Glazed chicken wings with a creamy dip and celery sticks",
  },
];

const pepperoni = DEALS["pepperoni-classic"];
const smash = DEALS["double-smash"];

export default function Home() {
  return (
    <div className="flex min-h-svh flex-col bg-cream text-espresso">
      <header className="sticky top-0 z-30 bg-cream">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between pl-6 pr-2 lg:px-8">
          <h1 className="font-display text-[1.625rem] font-semibold italic leading-none tracking-[-0.01em] text-tomato">
            Crust &amp; Co.
          </h1>
          <CartButton />
        </div>
      </header>

      <main id="main" className="flex-1">
        <HeroSlider slides={SLIDES} />

        <section aria-labelledby="deals" className="mx-auto w-full max-w-6xl px-6 pt-6 lg:px-10 lg:pt-10">
          <h2 id="deals" className="font-display text-[2rem] italic leading-tight text-espresso md:text-[2.5rem]">
            This week&rsquo;s deals
          </h2>
          <div className="mt-5 grid gap-4 md:mt-7 md:grid-cols-2 md:gap-6">
            <PromoBanner
              title={pepperoni.title}
              blurb={pepperoni.blurb}
              price={formatPrice(pepperoni.priceCents)}
              regularPrice={formatPrice(priceOf(pepperoni.preset))}
              href="/pizza?deal=pepperoni-classic"
              art="promo-slice-1"
              tone="tomato"
            />
            <PromoBanner
              title={smash.title}
              blurb={smash.blurb}
              price={formatPrice(smash.priceCents)}
              regularPrice={formatPrice(priceOf(smash.preset))}
              href="/burger?deal=double-smash"
              art="hero-burger"
              tone="espresso"
            />
          </div>
        </section>

        <HowItWorks />
      </main>
    </div>
  );
}
