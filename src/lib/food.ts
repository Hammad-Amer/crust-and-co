import manifest from "@/generated/food-manifest.json";

/** One processed image: its trimmed size, the thumbnail width and the srcSet widths (ascending). */
type FoodEntry = { w: number; h: number; thumb: number; sizes: number[] };
const entries = manifest as unknown as Record<string, FoodEntry>;

/** Naming used for images that aren't in the manifest (yet): the full-size layer widths. */
const FALLBACK: FoodEntry = { w: 1, h: 1, thumb: 96, sizes: [480, 720] };

const entryOf = (name: string): FoodEntry => (Object.hasOwn(entries, name) ? entries[name] : FALLBACK);

/** `thumb` is the tiny chip/cart variant; `sm` and `lg` are the smallest and largest srcSet widths. */
export type FoodVariant = "thumb" | "sm" | "lg";

export function hasFood(name: string): boolean {
  return Object.hasOwn(entries, name);
}

/** Height / width of the processed image, or 1 if the image is unknown. */
export function foodRatio(name: string): number {
  const m = entryOf(name);
  return m.h / m.w;
}

/** Unknown names fall back to the default naming instead of throwing. */
export function foodSrc(name: string, variant: FoodVariant): string {
  const { thumb, sizes } = entryOf(name);
  const width = variant === "thumb" ? thumb : variant === "sm" ? sizes[0] : sizes[sizes.length - 1];
  return `/food/${name}-${width}.webp`;
}

/** Every srcSet width (the thumbnail is left out: it is only ever used on its own). */
export function foodSrcSet(name: string): string {
  return entryOf(name)
    .sizes.map((s) => `/food/${name}-${s}.webp ${s}w`)
    .join(", ");
}
