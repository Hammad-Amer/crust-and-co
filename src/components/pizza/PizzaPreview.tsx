"use client";

import type { ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion, type Transition } from "motion/react";
import FoodImage from "@/components/FoodImage";
import { CRUSTS, PIZZA_CHEESES, SAUCES, SIZE_SCALE, type Crust, type PizzaConfig, type PizzaTopping } from "@/lib/catalog";
import { foodRatio } from "@/lib/food";
import { describe } from "@/lib/pricing";
import { placeToppings } from "@/lib/scatter";

/** Sauce disc diameter as a fraction of the stage, per crust (the rim width differs). */
const SAUCE_DIAMETER: Record<Crust, number> = { classic: 0.8, thin: 0.88, stuffed: 0.76 };
const CHEESE_OF_SAUCE = 0.94;
/** Topping sprite width, % of the stage. */
const TOPPING_WIDTH: Partial<Record<PizzaTopping, number>> = { corn: 9, sausage: 10, basil: 11 };
const DEFAULT_TOPPING_WIDTH = 12;
const EXTRA_CHEESE_ROTATION = 137;

const BASE_SIZES = "(min-width: 1024px) 640px, 92vw";
const TOPPING_SIZES = "(min-width: 1024px) 80px, 12vw";
/** Thumbnail hint: picks the small variant of every layer. */
const THUMB_SIZES = "64px";
const TOPPING_SHADOW = "drop-shadow(0 2px 2px rgb(0 0 0 / .25))";

const FADE: Transition = { duration: 0.22, ease: "easeOut" };
const SIZE_SPRING: Transition = { type: "spring", stiffness: 260, damping: 24 };
const DROP_SPRING = { type: "spring", stiffness: 500, damping: 26 } as const;
const LIFT: Transition = { duration: 0.15, ease: "easeIn" };
const GLIDE: Transition = { duration: 0.3, ease: "easeOut" };
const INSTANT: Transition = { duration: 0 };

/**
 * Rounded so the SSR transform strings survive the browser's CSS number normalisation unchanged
 * (long decimals get shortened on parse, which shows up as a hydration mismatch).
 */
const round = (v: number, digits: number) => Math.round(v * 10 ** digits) / 10 ** digits;

const imageOf = <T extends string>(opts: { id: T; image?: string }[], id: T) =>
  opts.find((o) => o.id === id)?.image;

/**
 * Layered pizza preview. `static` renders a still thumbnail: no animation, lazy small images, pure render.
 */
export default function PizzaPreview({ config, static: still = false }: { config: PizzaConfig; static?: boolean }) {
  const reduce = useReducedMotion() ?? false;
  const t = (normal: Transition): Transition => (reduce ? INSTANT : normal);

  const crustImage = imageOf(CRUSTS, config.crust);
  const sauceImage = imageOf(SAUCES, config.sauce);
  const cheeseImage = imageOf(PIZZA_CHEESES, config.cheese);
  const sauceD = SAUCE_DIAMETER[config.crust];
  /** Cheese radius as % of the stage: toppings are placed relative to it. */
  const cheeseR = sauceD * CHEESE_OF_SAUCE * 50;

  const seen = new Map<PizzaTopping, number>();
  const placements = placeToppings(config.toppings).map((p) => {
    const index = seen.get(p.topping) ?? 0;
    seen.set(p.topping, index + 1);
    return {
      ...p,
      index,
      xPct: round(p.x * cheeseR, 2),
      yPct: round(p.y * cheeseR, 2),
      rotation: round(p.rotation, 1),
      scale: round(p.scale, 3),
      enterScale: round(1.25 * p.scale, 3),
    };
  });

  if (still) {
    return (
      <div role="img" aria-label={describe(config)} className="relative aspect-square w-full select-none">
        <div className="absolute inset-0" style={{ transform: `scale(${SIZE_SCALE[config.size]})` }}>
          {crustImage && <FoodImage name={crustImage} sizes={THUMB_SIZES} className="absolute inset-0 h-full w-full" />}
          <div className="absolute inset-0" style={{ transform: `scale(${sauceD})` }}>
            {sauceImage && <FoodImage name={sauceImage} sizes={THUMB_SIZES} className="absolute inset-0 h-full w-full" />}
            <div className="absolute inset-0" style={{ transform: `scale(${CHEESE_OF_SAUCE})` }}>
              {cheeseImage && <FoodImage name={cheeseImage} sizes={THUMB_SIZES} className="absolute inset-0 h-full w-full" />}
              {cheeseImage && config.extraCheese && (
                <FoodImage
                  name={cheeseImage}
                  sizes={THUMB_SIZES}
                  className="absolute inset-0 h-full w-full opacity-90"
                  style={{ transform: `rotate(${EXTRA_CHEESE_ROTATION}deg)` }}
                />
              )}
            </div>
          </div>
          {placements.map((p) => {
            const name = `top-${p.topping}`;
            const width = TOPPING_WIDTH[p.topping] ?? DEFAULT_TOPPING_WIDTH;
            return (
              <div
                key={p.key}
                className="pointer-events-none absolute inset-0"
                style={{ transform: `translate(${p.xPct}%, ${p.yPct}%)` }}
              >
                <div
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
                  style={{ width: `${width}%`, aspectRatio: `1 / ${foodRatio(name)}` }}
                >
                  <FoodImage
                    name={name}
                    sizes={THUMB_SIZES}
                    className="h-full w-full"
                    style={{ transform: `rotate(${p.rotation}deg) scale(${p.scale})` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div role="img" aria-label={describe(config)} className="relative aspect-square w-full select-none">
      <motion.div
        className="absolute inset-0"
        initial={false}
        animate={{ scale: SIZE_SCALE[config.size] }}
        transition={t(SIZE_SPRING)}
      >
        <AnimatePresence initial={false}>
          {crustImage && (
            <motion.div
              key={crustImage}
              className="absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={t(FADE)}
            >
              <FoodImage name={crustImage} sizes={BASE_SIZES} eager className="h-full w-full" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Sauce disc; cheese sits inside it at CHEESE_OF_SAUCE. */}
        <motion.div
          className="absolute inset-0"
          initial={false}
          animate={{ scale: sauceD }}
          transition={t(SIZE_SPRING)}
        >
          <CrossFade layerKey={sauceImage} t={t}>
            {sauceImage && <FoodImage name={sauceImage} sizes={BASE_SIZES} className="h-full w-full" />}
          </CrossFade>
          <div className="absolute inset-0" style={{ transform: `scale(${CHEESE_OF_SAUCE})` }}>
            <CrossFade layerKey={cheeseImage} t={t}>
              {cheeseImage && <FoodImage name={cheeseImage} sizes={BASE_SIZES} className="h-full w-full" />}
            </CrossFade>
            <CrossFade layerKey={config.extraCheese && cheeseImage ? `extra-${cheeseImage}` : undefined} t={t}>
              {cheeseImage && (
                <FoodImage
                  name={cheeseImage}
                  sizes={BASE_SIZES}
                  className="h-full w-full opacity-90"
                  style={{ transform: `rotate(${EXTRA_CHEESE_ROTATION}deg)` }}
                />
              )}
            </CrossFade>
          </div>
        </motion.div>

        <div className="absolute inset-0">
          <AnimatePresence>
            {placements.map((p) => {
              const name = `top-${p.topping}`;
              const width = TOPPING_WIDTH[p.topping] ?? DEFAULT_TOPPING_WIDTH;
              return (
                // Stage-sized wrapper: translate % is of the stage, so the piece's offset from the centre
                // is a pure transform and glides (or snaps, with reduced motion) when the crust changes.
                <motion.div
                  key={p.key}
                  className="pointer-events-none absolute inset-0"
                  initial={false}
                  animate={{ x: `${p.xPct}%`, y: `${p.yPct}%` }}
                  transition={t(GLIDE)}
                >
                  <div
                    className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
                    style={{ width: `${width}%`, aspectRatio: `1 / ${foodRatio(name)}` }}
                  >
                    <motion.div
                      className="h-full w-full"
                      initial={{ y: -24, scale: p.enterScale, rotate: p.rotation, opacity: 0 }}
                      animate={{
                        y: 0,
                        scale: p.scale,
                        rotate: p.rotation,
                        opacity: 1,
                        transition: reduce ? INSTANT : { ...DROP_SPRING, delay: p.index * 0.04 },
                      }}
                      exit={{ y: -12, opacity: 0, transition: t(LIFT) }}
                    >
                      <FoodImage
                        name={name}
                        sizes={TOPPING_SIZES}
                        className="h-full w-full"
                        style={{ filter: TOPPING_SHADOW }}
                      />
                    </motion.div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}

/** Cross-fades a full-size layer when its key changes: the new layer fades in while scaling 0.94 → 1. */
function CrossFade({
  layerKey,
  t,
  children,
}: {
  layerKey: string | undefined;
  t: (normal: Transition) => Transition;
  children: ReactNode;
}) {
  return (
    <AnimatePresence initial={false}>
      {layerKey && (
        <motion.div
          key={layerKey}
          className="absolute inset-0"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={t(FADE)}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
