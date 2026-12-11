"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRef } from "react";
import FoodImage from "@/components/FoodImage";
import { DEALS, type BurgerConfig, type PizzaConfig } from "@/lib/catalog";
import { foodRatio, hasFood } from "@/lib/food";
import { useTilt } from "./useTilt";

// Fallback art, only fetched if a hero photo is missing from the manifest.
const PizzaPreview = dynamic(() => import("@/components/pizza/PizzaPreview"));
const BurgerPreview = dynamic(() => import("@/components/burger/BurgerPreview"));

export type HeroSlideId = "pizza" | "burger" | "wings";

export interface HeroSlideData {
  id: HeroSlideId;
  kicker: string;
  headline: string;
  /** Formatted "from" price, e.g. "$9.90". */
  fromPrice: string;
  /** Builder route. Without one the button opens the wings "coming soon" sheet. */
  href?: string;
  /** Hero photo key in the food manifest. */
  art: string;
  alt: string;
}

/** Art width per slide: phones size by the stage height so the text always fits under it. */
const ART_WIDTH: Record<HeroSlideId, string> = {
  pizza: "w-[min(78vw,40svh,34rem)] md:w-[min(38vw,58svh,34rem)]",
  burger: "w-[min(70vw,37svh,30rem)] md:w-[min(32vw,54svh,30rem)]",
  wings: "w-[min(90vw,66svh,42rem)] md:w-[min(44vw,90svh,40rem)]",
};

const ART_SIZES: Record<HeroSlideId, string> = {
  pizza: "(min-width: 768px) 34rem, 78vw",
  burger: "(min-width: 768px) 30rem, 70vw",
  wings: "(min-width: 768px) 40rem, 90vw",
};

/** Contact shadow under the food: a soft disc for the top-down pizza, a flat ellipse for side-on food. */
const SHADOW: Record<HeroSlideId, string> = {
  pizza: "inset-[5%] translate-y-[4%] rounded-full bg-espresso/30 blur-xl",
  burger: "inset-x-[10%] -bottom-[3%] h-[9%] rounded-[50%] bg-espresso/30 blur-lg",
  wings: "inset-x-[6%] -bottom-[4%] h-[14%] rounded-[50%] bg-espresso/25 blur-lg",
};

interface Sprite {
  name: string;
  /** Position and size on the stage, as Tailwind classes. */
  className: string;
  /** Extra travel while swiping, as a fraction of a slide width: bigger reads as closer. Read by HeroSlider. */
  rate: number;
}

const SPRITE_SIZES = "(min-width: 768px) 96px, 15vw";

/**
 * Loose garnishes per slide, drawn from what goes into that food: pizza gets basil and pepperoni, the burger
 * red onion and basil, the wings jalapeño and basil. Any sprite without its photo is left out.
 */
const SPRITES: Record<HeroSlideId, Sprite[]> = {
  pizza: [
    { name: "top-basil", className: "left-[4%] top-[6%] w-[15%] -rotate-[18deg]", rate: 0.16 },
    { name: "top-pepperoni", className: "right-[2%] top-[30%] w-[12%] rotate-12", rate: 0.42 },
    { name: "top-pepperoni", className: "bottom-[6%] left-[12%] w-[9%] -rotate-[30deg]", rate: 0.7 },
  ],
  burger: [
    { name: "top-basil", className: "right-[6%] top-[4%] w-[14%] rotate-[24deg]", rate: 0.2 },
    { name: "top-red-onion", className: "left-[1%] top-[44%] w-[12%] -rotate-6", rate: 0.5 },
    { name: "top-red-onion", className: "bottom-[8%] right-[10%] w-[9%] rotate-[40deg]", rate: 0.75 },
  ],
  wings: [
    { name: "top-basil", className: "left-[8%] top-[8%] w-[13%] rotate-[10deg]", rate: 0.18 },
    { name: "top-jalapeno", className: "right-[6%] top-[10%] w-[10%] -rotate-12", rate: 0.46 },
    { name: "top-jalapeno", className: "bottom-[10%] right-[18%] w-[8%] rotate-[28deg]", rate: 0.68 },
  ],
};

interface HeroSlideProps {
  slide: HeroSlideData;
  index: number;
  count: number;
  active: boolean;
  /**
   * Hold back this slide's photos (an off-screen slide before the visitor shows any interest in the slider):
   * the art keeps its box, the garnishes are left out, and nothing is downloaded yet.
   */
  deferArt?: boolean;
  /** Opens the wings sheet; gets the button so focus can return to it when the sheet closes. */
  onWings: (trigger: HTMLElement) => void;
  onWingsIntent: () => void;
}

export default function HeroSlide({
  slide,
  index,
  count,
  active,
  deferArt = false,
  onWings,
  onWingsIntent,
}: HeroSlideProps) {
  const ref = useRef<HTMLElement>(null);
  const art = useRef<HTMLDivElement>(null);
  useTilt(ref, art, active);
  const first = index === 0;

  const cta =
    "inline-flex h-12 items-center justify-center rounded-full bg-tomato px-7 font-body text-base font-semibold text-cream shadow-[0_12px_24px_-14px_rgb(200_54_31/0.95)] transition-[transform,background-color] duration-150 hover:bg-[#b02f1b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-espresso active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100";

  return (
    <section
      ref={ref}
      id={`hero-${slide.id}`}
      role="group"
      aria-roledescription="slide"
      aria-label={`${index + 1} of ${count}`}
      className="h-full w-full"
    >
      <div className="mx-auto grid h-full max-w-6xl grid-rows-[minmax(0,1fr)_auto] px-6 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:grid-rows-1 md:items-center md:gap-8 lg:px-10">
        {/* Stage */}
        <div className="relative flex min-h-0 items-center justify-center md:order-2 md:h-full">
          <div
            aria-hidden
            className="absolute left-1/2 top-1/2 aspect-square h-[94%] max-h-[min(96vw,40rem)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-surface shadow-[inset_0_0_0_1px_rgb(42_26_18/0.05),inset_0_-24px_48px_-30px_rgb(42_26_18/0.4)] md:h-[78%]"
          />

          {SPRITES[slide.id]
            .filter((s) => !deferArt && hasFood(s.name))
            .map((s, i) => (
              <ParallaxSprite key={i} sprite={s} />
            ))}

          <div className="relative [perspective:900px]">
            <div aria-hidden className={`absolute ${SHADOW[slide.id]}`} />
            <div className="hero-float">
              <div ref={art} className="will-change-transform">
                <SlideArt slide={slide} priority={first} defer={deferArt} />
              </div>
            </div>
          </div>
        </div>

        {/* Copy */}
        <div className="pb-1 pt-3 md:order-1 md:pb-0 md:pt-0">
          <p className="font-body text-sm font-medium text-basil md:text-base">{slide.kicker}</p>
          <h2 className="mt-1.5 max-w-[13ch] text-balance font-display text-[clamp(2.25rem,9.6vw,3rem)] italic leading-[1.02] tracking-[-0.015em] text-espresso md:mt-3 md:text-[clamp(3rem,5.4vw,4.75rem)]">
            {slide.headline}
          </h2>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3 md:mt-7">
            {slide.href ? (
              <Link href={slide.href} className={cta}>
                Customize &amp; Order
              </Link>
            ) : (
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={(e) => onWings(e.currentTarget)}
                onPointerEnter={onWingsIntent}
                onFocus={onWingsIntent}
                className={cta}
              >
                Customize &amp; Order
              </button>
            )}
            <p className="font-body text-[0.9375rem] text-espresso/75">
              from <span className="font-semibold tabular-nums text-espresso">{slide.fromPrice}</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function SlideArt({ slide, priority, defer }: { slide: HeroSlideData; priority: boolean; defer: boolean }) {
  const width = ART_WIDTH[slide.id];
  if (hasFood(slide.art)) {
    if (defer) {
      // Same box as the photo (FoodImage's 100 × h attributes with h-auto), so swapping it in shifts nothing.
      return (
        <div
          role="img"
          aria-label={slide.alt}
          className={`block ${width}`}
          style={{ aspectRatio: `100 / ${Math.round(100 * foodRatio(slide.art))}` }}
        />
      );
    }
    return (
      <FoodImage
        name={slide.art}
        alt={slide.alt}
        sizes={ART_SIZES[slide.id]}
        priority={priority}
        className={`block h-auto select-none ${width}`}
      />
    );
  }
  if (slide.id === "pizza") {
    return (
      <div className={width}>
        <PizzaPreview config={DEALS["pepperoni-classic"].preset as PizzaConfig} />
      </div>
    );
  }
  if (slide.id === "burger") {
    return (
      <div className={width}>
        <BurgerPreview config={DEALS["double-smash"].preset as BurgerConfig} />
      </div>
    );
  }
  return (
    <div
      role="img"
      aria-label="Wings, coming soon"
      className={`grid aspect-square max-w-[60svh] place-items-center rounded-full bg-basil/15 ${width}`}
    >
      <span className="font-display text-3xl italic text-basil">Coming soon</span>
    </div>
  );
}

/** A loose garnish. HeroSlider moves it sideways while the slides are swiped (`data-rate`). */
function ParallaxSprite({ sprite }: { sprite: Sprite }) {
  return (
    <div aria-hidden data-rate={sprite.rate} className={`pointer-events-none absolute ${sprite.className}`}>
      <FoodImage
        name={sprite.name}
        sizes={SPRITE_SIZES}
        className="h-auto w-full drop-shadow-[0_3px_3px_rgb(42_26_18/0.25)]"
      />
    </div>
  );
}
