import Link from "next/link";
import FoodImage from "@/components/FoodImage";
import { hasFood } from "@/lib/food";

interface PromoBannerProps {
  title: string;
  blurb: string;
  /** Formatted deal price, e.g. "$13.90". */
  price: string;
  /** Formatted price of the same build without the deal. */
  regularPrice: string;
  href: string;
  art: string;
  tone: "tomato" | "espresso";
}

const TONE = {
  tomato: { card: "bg-tomato", focus: "focus-visible:outline-espresso", pill: "bg-cream text-tomato" },
  espresso: { card: "bg-espresso", focus: "focus-visible:outline-tomato", pill: "bg-tomato text-cream" },
} as const;

/** A deal card: copy and prices on the left, the food spilling off the right edge. The whole card is the link. */
export default function PromoBanner({ title, blurb, price, regularPrice, href, art, tone }: PromoBannerProps) {
  const t = TONE[tone];
  return (
    <Link
      href={href}
      className={`group relative isolate flex min-h-52 overflow-hidden rounded-[1.75rem] ${t.card} p-6 text-cream focus-visible:outline-3 focus-visible:outline-offset-3 ${t.focus} md:min-h-60 md:p-8`}
    >
      <div className="relative z-10 flex max-w-[58%] flex-col">
        <h3 className="font-display text-[1.75rem] italic leading-[1.05] md:text-[2.125rem]">{title}</h3>
        <p className="mt-2 font-body text-[0.9375rem] leading-snug">{blurb}</p>
        <p className="mt-auto flex items-baseline gap-2.5 pt-5">
          <span className="font-display text-[2rem] italic leading-none tabular-nums">{price}</span>
          <span className="font-body text-sm">
            <span className="sr-only">instead of </span>
            <s className="tabular-nums">{regularPrice}</s>
          </span>
        </p>
        <span
          className={`mt-4 inline-flex h-11 w-fit items-center rounded-full px-5 font-body text-[0.9375rem] font-semibold ${t.pill}`}
        >
          Get the deal
        </span>
      </div>

      <div
        aria-hidden
        className="absolute -right-[14%] top-1/2 w-[58%] max-w-[22rem] -translate-y-1/2 rotate-[-14deg] transition-transform duration-500 ease-out group-hover:rotate-[-8deg] group-hover:scale-[1.03] motion-reduce:transition-none md:-right-[8%] md:w-[56%]"
      >
        {hasFood(art) && (
          <FoodImage
            name={art}
            sizes="(min-width: 768px) 22rem, 58vw"
            className="h-auto w-full drop-shadow-[0_18px_22px_rgb(42_26_18/0.45)]"
          />
        )}
      </div>
    </Link>
  );
}
