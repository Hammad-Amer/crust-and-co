import type { CSSProperties } from "react";
import { foodRatio, foodSrc, foodSrcSet } from "@/lib/food";

interface FoodImageProps {
  /** Food asset key, e.g. "crust-classic" or "top-pepperoni". */
  name: string;
  /** Responsive `sizes` hint for picking the srcSet variant. Not used with `thumb`. */
  sizes?: string;
  /** The tiny fixed-size variant only (chips, cart thumbnails): no srcSet. */
  thumb?: boolean;
  alt?: string;
  /** Load right away instead of lazily (images that are on screen at first paint). */
  eager?: boolean;
  /** The page's main image (LCP): eager and fetched at high priority. */
  priority?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** Plain <img> for the pre-optimised food assets (no next/image: they are already WebP at fixed widths). */
export default function FoodImage({ name, sizes, thumb, alt = "", eager, priority, className, style }: FoodImageProps) {
  const ratio = foodRatio(name);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={foodSrc(name, thumb ? "thumb" : "sm")}
      srcSet={thumb ? undefined : foodSrcSet(name)}
      sizes={thumb ? undefined : sizes}
      alt={alt}
      width={100}
      height={Math.round(100 * ratio)}
      draggable={false}
      decoding="async"
      loading={eager || priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      className={className}
      style={style}
    />
  );
}
