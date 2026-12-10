import manifest from "@/generated/food-manifest.json";

const sizes = manifest as Record<string, { w: number; h: number }>;

export function hasFood(name: string): boolean {
  return name in sizes;
}

/** Height / width of the processed image, or 1 if the image is unknown. */
export function foodRatio(name: string): number {
  const m = sizes[name];
  return m ? m.h / m.w : 1;
}

export function foodSrc(name: string, size: 480 | 960): string {
  return `/food/${name}-${size}.webp`;
}

export function foodSrcSet(name: string): string {
  return `${foodSrc(name, 480)} 480w, ${foodSrc(name, 960)} 960w`;
}
