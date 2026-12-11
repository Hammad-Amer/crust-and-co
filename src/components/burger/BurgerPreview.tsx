"use client";

import { useId } from "react";
import { AnimatePresence, m, useReducedMotion, type Transition } from "motion/react";
import FoodImage from "@/components/FoodImage";
import { computeStack, layersFor, thicknessOf, type BurgerLayer } from "@/lib/burger-stack";
import type { BurgerConfig } from "@/lib/catalog";
import { hasFood } from "@/lib/food";
import { describe } from "@/lib/pricing";
import BurgerPlaceholder from "./BurgerPlaceholder";

/**
 * Stage geometry, as fractions of the square stage. The tallest build (double + every extra) is 1.22 stack
 * widths tall, so at 0.7 wide it tops out at 0.085 + 0.854 ≈ 94% of the stage: nothing clips on a phone.
 */
const STACK_WIDTH = 0.7;
const STACK_BASE = 0.085;

const LAYER_SIZES = "(min-width: 1024px) 420px, 65vw";
/** Layers on screen in every build at first paint: loaded eagerly; the rest load lazily. */
const EAGER_LAYERS = new Set(["bun-bottom", "patty-1", "bun-top"]);

const RISE: Transition = { type: "spring", stiffness: 260, damping: 30 };
const DROP: Transition = { type: "spring", stiffness: 420, damping: 26 };
const LIFT: Transition = { duration: 0.18, ease: "easeIn" };
const SWAP: Transition = { duration: 0.2, ease: "easeOut" };
const INSTANT: Transition = { duration: 0 };

/** Rounded so the SSR style strings survive the browser's CSS number normalisation unchanged. */
const round = (v: number, digits: number) => Math.round(v * 10 ** digits) / 10 ** digits;
const pct = (v: number) => `${round(v * 100, 2)}%`;

/**
 * Side-on burger preview. `static` renders a still thumbnail: no animation, lazy thumbnail-size images, pure render.
 */
export default function BurgerPreview({ config, static: still = false }: { config: BurgerConfig; static?: boolean }) {
  const reduce = useReducedMotion() ?? false;
  const t = (normal: Transition): Transition => (reduce ? INSTANT : normal);

  const layers = layersFor(config);
  const bottoms = new Map(computeStack(layers).map((s) => [s.id, s.bottom]));
  // Real photos only once every layer in this build has one; a photo patty between drawn buns looks wrong.
  const photos = layers.every((l) => l.kind === "sauce" || hasFood(l.image));

  if (still) {
    return (
      <div role="img" aria-label={describe(config)} className="relative aspect-square w-full select-none">
        <Plate />
        <div aria-hidden className="absolute bottom-[6.6%] left-[17%] h-[4.5%] w-[66%] rounded-[50%] bg-espresso/30 blur-[1.5px]" />
        {layers.map((layer, z) => (
          <div
            key={layer.id}
            className="pointer-events-none absolute inset-0"
            style={{ zIndex: z + 1, transform: `translateY(${pct(-(bottoms.get(layer.id) ?? 0) * STACK_WIDTH)})` }}
          >
            <div className="absolute" style={layerBox(layer)}>
              <div className="relative h-full w-full drop-shadow-[0_0.5px_0.5px_rgb(42_26_18/0.22)]">
                {photos && layer.kind !== "sauce" ? (
                  <FoodImage
                    name={layer.image}
                    thumb
                    className="absolute left-0 top-1/2 w-full -translate-y-1/2"
                  />
                ) : (
                  <BurgerPlaceholder layer={layer} />
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div role="img" aria-label={describe(config)} className="relative aspect-square w-full select-none">
      <Plate />
      {/* Contact shadow under the bottom bun. */}
      <div
        aria-hidden
        className="absolute bottom-[6.6%] left-[17%] h-[4.5%] w-[66%] rounded-[50%] bg-espresso/30 blur-[6px]"
      />

      <AnimatePresence initial={false}>
        {layers.map((layer, z) => (
          // Stage-sized wrapper: its translateY % is of the (square) stage, so a layer's height in the stack
          // is a pure transform and springs when layers below it come or go.
          <m.div
            key={layer.id}
            className="pointer-events-none absolute inset-0"
            style={{ zIndex: z + 1 }}
            initial={false}
            animate={{ y: pct(-(bottoms.get(layer.id) ?? 0) * STACK_WIDTH) }}
            transition={t(RISE)}
          >
            <div className="absolute" style={layerBox(layer)}>
              <m.div
                className="h-full w-full drop-shadow-[0_1.5px_1.5px_rgb(42_26_18/0.22)]"
                initial={{ y: -40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -24, opacity: 0, transition: t(LIFT) }}
                transition={t(DROP)}
              >
                <LayerArt layer={layer} photo={photos} t={t} />
              </m.div>
            </div>
          </m.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/** A layer's band in the stack, positioned from the stage's bottom edge. */
function layerBox(layer: BurgerLayer) {
  return {
    left: pct((1 - STACK_WIDTH) / 2),
    bottom: pct(STACK_BASE),
    width: pct(STACK_WIDTH),
    aspectRatio: `100 / ${round(thicknessOf(layer) * 100, 2)}`,
  };
}

/** The layer's photo or drawing; a swap (e.g. brioche → sesame) cross-fades in place. */
function LayerArt({
  layer,
  photo,
  t,
}: {
  layer: BurgerLayer;
  photo: boolean;
  t: (normal: Transition) => Transition;
}) {
  const key = `${photo && layer.kind !== "sauce" ? "photo" : "art"}-${layer.image}-${layer.sauce ?? ""}`;
  return (
    <AnimatePresence initial={false}>
      <m.div
        key={key}
        className="absolute inset-0"
        initial={{ opacity: 0.4, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={t(SWAP)}
      >
        {photo && layer.kind !== "sauce" ? (
          // Photos are centred on their band; anything taller than the band overlaps its neighbours evenly.
          <FoodImage
            name={layer.image}
            sizes={LAYER_SIZES}
            eager={EAGER_LAYERS.has(layer.id)}
            className="absolute left-0 top-1/2 w-full -translate-y-1/2"
          />
        ) : (
          <BurgerPlaceholder layer={layer} />
        )}
      </m.div>
    </AnimatePresence>
  );
}

/** A side-on plate the burger sits on, in the same surface tone as the pizza plate. */
function Plate() {
  // Per-instance ids: a cart thumbnail and the builder preview can be on screen together.
  const uid = useId().replace(/[^\w-]/g, "");
  const top = `${uid}-plate-top`;
  const well = `${uid}-plate-well`;
  return (
    <svg
      aria-hidden
      viewBox="0 0 100 16"
      className="absolute bottom-[1%] left-[4%] w-[92%] overflow-visible"
      focusable="false"
    >
      <defs>
        <linearGradient id={top} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F8ECD7" />
          <stop offset="1" stopColor="#EAD3AF" />
        </linearGradient>
        <radialGradient id={well} cx="0.5" cy="0.35" r="0.65">
          <stop offset="0" stopColor="#EFDDBE" />
          <stop offset="1" stopColor="#E3CBA4" />
        </radialGradient>
      </defs>
      <ellipse cx="50" cy="8.9" rx="49.6" ry="6.9" fill="#D9BF95" />
      <ellipse cx="50" cy="7.7" rx="49.6" ry="6.6" fill={`url(#${top})`} />
      <ellipse cx="50" cy="7.9" rx="37" ry="4.3" fill={`url(#${well})`} />
      <path d="M14,4.6 Q50,0.4 86,4.6" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="0.5" fill="none" />
    </svg>
  );
}
