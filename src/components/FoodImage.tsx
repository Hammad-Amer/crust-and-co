import type { CSSProperties } from "react";
import { foodRatio, foodSrc, foodSrcSet } from "@/lib/food";

interface FoodImageProps {
  /** Food asset key, e.g. "crust-classic" or "top-pepperoni". */
  name: string;
  /** Responsive `sizes` hint for picking the srcSet variant. */
  sizes: string;
  alt?: string;
  eager?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** Plain <img> for the pre-optimised food assets (no next/image: they are already WebP at two widths). */
export default function FoodImage({ name, sizes, alt = "", eager, className, style }: FoodImageProps) {
  const ratio = foodRatio(name);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={foodSrc(name, "sm")}
      srcSet={foodSrcSet(name)}
      sizes={sizes}
      alt={alt}
      width={100}
      height={Math.round(100 * ratio)}
      draggable={false}
      decoding="async"
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      className={className}
      style={style}
    />
  );
}
