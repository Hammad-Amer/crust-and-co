import FoodImage from "@/components/FoodImage";
import { formatPrice } from "@/lib/pricing";

interface ChipProps {
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
  label: string;
  priceCents?: number;
  /** Food asset key for a small round thumbnail. */
  image?: string;
  /** "add" shows "+$1.75" (and nothing when free); "absolute" shows the full price. */
  priceMode?: "add" | "absolute";
  /** Reserve the thumbnail slot even without an image, so chips in a group line up. */
  thumb?: boolean;
  /** A colour dot in the thumbnail slot, for options with no photo (e.g. sauces). */
  swatch?: string;
}

export default function Chip({
  selected,
  disabled,
  onClick,
  label,
  priceCents,
  image,
  priceMode = "add",
  swatch,
  thumb = Boolean(image || swatch),
}: ChipProps) {
  const price =
    priceCents === undefined
      ? null
      : priceMode === "absolute"
        ? formatPrice(priceCents)
        : priceCents > 0
          ? `+${formatPrice(priceCents)}`
          : null;

  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={[
        "group inline-flex min-h-11 items-center gap-2 rounded-full border py-1.5 font-body text-[0.9375rem] leading-tight",
        "transition-colors duration-150 motion-reduce:transition-none",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato",
        "disabled:cursor-not-allowed disabled:opacity-40",
        thumb ? "pl-1.5 pr-4" : "px-4",
        selected
          ? "border-espresso bg-espresso text-cream"
          : "border-espresso/12 bg-surface/55 text-espresso enabled:hover:border-espresso/35",
      ].join(" ")}
    >
      {thumb && (
        <span
          className={[
            "relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-full",
            image ? "bg-cream" : swatch ? "" : "border border-dashed border-current/40",
            selected ? "ring-2 ring-cream/80" : "",
          ].join(" ")}
        >
          {image && <FoodImage name={image} sizes="32px" className="size-full object-cover scale-[1.15]" />}
          {!image && swatch && (
            <span
              className="size-5 rounded-full shadow-[inset_0_-2px_3px_rgb(42_26_18/0.25),inset_0_0_0_1px_rgb(42_26_18/0.12)]"
              style={{ backgroundColor: swatch }}
            />
          )}
        </span>
      )}
      <span className="font-medium">{label}</span>
      {price && (
        <span className={selected ? "text-cream/75" : "text-espresso/70"}>{price}</span>
      )}
    </button>
  );
}
