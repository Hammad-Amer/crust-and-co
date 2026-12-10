import { VEGS, type BurgerConfig, type BurgerSauce } from "./catalog";

export interface BurgerLayer {
  /** Stable across builds (e.g. "patty-2", "veg-lettuce", "sauce-top") so the stack can animate its reflow. */
  id: string;
  /** Food asset key; every sauce uses the shared key "sauce" (sauces are always drawn, never photographed). */
  image: string;
  kind: "bun" | "patty" | "cheese" | "bacon" | "veg" | "sauce";
  sauce?: BurgerSauce;
}

/**
 * Visible thickness of each layer as a fraction of the stack width, keyed by `image`.
 * Placeholders are drawn exactly this tall; real photos will be tuned to the same values.
 */
export const LAYER_METRICS: Record<string, { thickness: number }> = {
  "bun-bottom": { thickness: 0.2 },
  "patty-beef": { thickness: 0.16 },
  "patty-chicken": { thickness: 0.16 },
  "patty-veggie": { thickness: 0.16 },
  "cheese-cheddar-slice": { thickness: 0.03 },
  "cheese-swiss-slice": { thickness: 0.03 },
  bacon: { thickness: 0.05 },
  lettuce: { thickness: 0.06 },
  tomato: { thickness: 0.06 },
  onion: { thickness: 0.03 },
  pickles: { thickness: 0.03 },
  jalapenos: { thickness: 0.03 },
  sauce: { thickness: 0.02 },
  "bun-brioche-top": { thickness: 0.34 },
  "bun-sesame-top": { thickness: 0.34 },
};

/**
 * The layers of a burger, bottom-up: bottom bun → sauces[1] → patty (+ cheese) → second patty (+ cheese)
 * → bacon → veg in menu order → sauces[0] → top bun.
 */
export function layersFor(c: BurgerConfig): BurgerLayer[] {
  const layers: BurgerLayer[] = [{ id: "bun-bottom", image: "bun-bottom", kind: "bun" }];
  const sauce = (id: string, s: BurgerSauce | undefined) => {
    if (s) layers.push({ id, image: "sauce", kind: "sauce", sauce: s });
  };

  sauce("sauce-bottom", c.sauces[1]);
  for (let n = 1; n <= (c.double ? 2 : 1); n++) {
    layers.push({ id: `patty-${n}`, image: `patty-${c.patty}`, kind: "patty" });
    if (c.cheese !== "none") layers.push({ id: `cheese-${n}`, image: `cheese-${c.cheese}-slice`, kind: "cheese" });
  }
  if (c.bacon) layers.push({ id: "bacon", image: "bacon", kind: "bacon" });
  for (const v of VEGS) {
    if (c.veg.includes(v.id)) layers.push({ id: `veg-${v.id}`, image: v.id, kind: "veg" });
  }
  sauce("sauce-top", c.sauces[0]);
  layers.push({ id: "bun-top", image: `bun-${c.bun}-top`, kind: "bun" });
  return layers;
}

export function thicknessOf(layer: BurgerLayer): number {
  return LAYER_METRICS[layer.image]?.thickness ?? 0;
}

/** Each layer's `bottom` in stack-width units: the summed thickness of everything below it. */
export function computeStack(layers: BurgerLayer[]): { id: string; bottom: number }[] {
  let bottom = 0;
  return layers.map((layer) => {
    const out = { id: layer.id, bottom: Math.round(bottom * 1e4) / 1e4 };
    bottom += thicknessOf(layer);
    return out;
  });
}
