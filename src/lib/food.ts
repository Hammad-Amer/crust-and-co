import manifest from "@/generated/food-manifest.json";

type FoodEntry = { w: number; h: number; sizes: [number, number] };
const entries = manifest as unknown as Record<string, FoodEntry>;

export function hasFood(name: string): boolean {
  return name in entries;
}

/** Height / width of the processed image, or 1 if the image is unknown. */
export function foodRatio(name: string): number {
  const m = entries[name];
  return m ? m.h / m.w : 1;
}

/** Unknown names fall back to the default 480/960 naming instead of throwing. */
export function foodSrc(name: string, variant: "sm" | "lg"): string {
  const sizes = entries[name]?.sizes ?? [480, 960];
  return `/food/${name}-${variant === "sm" ? sizes[0] : sizes[1]}.webp`;
}

export function foodSrcSet(name: string): string {
  const sizes = entries[name]?.sizes ?? [480, 960];
  return sizes.map((s) => `/food/${name}-${s}.webp ${s}w`).join(", ");
}
