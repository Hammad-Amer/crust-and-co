"use client";

import Link from "next/link";
import DealBadge from "@/components/builder/DealBadge";
import BurgerPreview from "@/components/burger/BurgerPreview";
import PizzaPreview from "@/components/pizza/PizzaPreview";
import { DEALS, PIZZA_SIZES, type ItemConfig } from "@/lib/catalog";
import { describe, formatPrice } from "@/lib/pricing";
import { MAX_QTY, cartLines, useCart } from "@/store/cart";

export type Line = ReturnType<typeof cartLines>[number];

/** Short product name for a line, e.g. "Large pizza" or "Double beef burger". */
export function itemName(c: ItemConfig): string {
  if (c.product === "pizza") {
    const size = PIZZA_SIZES.find((s) => s.id === c.size)?.label.split(" ")[0] ?? "";
    return `${size} pizza`.trim();
  }
  const name = `${c.double ? "Double " : ""}${c.patty} burger`;
  return name[0].toUpperCase() + name.slice(1);
}

/** The built item, still, on a small surface tile. Decorative: the name and summary sit next to it. */
function Thumbnail({ config }: { config: ItemConfig }) {
  return (
    <div aria-hidden className="relative size-16 shrink-0 overflow-hidden rounded-[1.125rem] bg-surface">
      {config.product === "pizza" ? (
        <div className="absolute inset-[7%]">
          <PizzaPreview config={config} static />
        </div>
      ) : (
        <div className="absolute inset-[2%]">
          <BurgerPreview config={config} static />
        </div>
      )}
    </div>
  );
}

const STEP =
  "grid size-11 place-items-center rounded-full text-espresso transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-tomato aria-disabled:cursor-default aria-disabled:text-espresso/30 aria-disabled:hover:bg-transparent motion-reduce:transition-none";
const TEXT_BUTTON =
  "inline-flex min-h-11 items-center rounded-full px-3 font-body text-sm font-medium transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-tomato motion-reduce:transition-none";

/**
 * One cart line: thumbnail, name, summary, deal badge, quantity stepper (1–20), Edit and Remove.
 * The steppers use aria-disabled at the limits so a focused button keeps focus.
 */
export default function CartLine({
  line,
  onEdit,
  onRemove,
}: {
  line: Line;
  /** Called when Edit is followed (the drawer closes itself). */
  onEdit?: () => void;
  onRemove: (id: string) => void;
}) {
  const setQty = useCart((s) => s.setQty);
  const { id, config, quantity, unitCents, discountCents, dealApplied, dealId } = line;
  const name = itemName(config);
  const each = unitCents - discountCents;
  const atMin = quantity <= 1;
  const atMax = quantity >= MAX_QTY;

  return (
    <article className="flex gap-3.5 py-4">
      <Thumbnail config={config} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-display text-[1.1875rem] italic leading-tight text-espresso">{name}</h3>
          <p className="shrink-0 font-body text-[0.9375rem] font-semibold tabular-nums text-espresso">
            {formatPrice(each * quantity)}
          </p>
        </div>
        <p className="mt-0.5 font-body text-[0.8125rem] leading-snug text-espresso/70">{describe(config)}</p>
        {quantity > 1 && (
          <p className="mt-0.5 font-body text-xs tabular-nums text-espresso/60">{formatPrice(each)} each</p>
        )}
        {dealApplied && dealId && (
          <div className="mt-2">
            <DealBadge title={DEALS[dealId].title} savingsCents={discountCents * quantity} />
          </div>
        )}

        <div className="-ml-1 mt-2 flex flex-wrap items-center gap-x-1">
          <div
            role="group"
            aria-label={`Quantity of ${name}`}
            className="mr-auto flex items-center rounded-full border border-espresso/15"
          >
            <button
              type="button"
              aria-label={`Decrease quantity of ${name}`}
              aria-disabled={atMin || undefined}
              onClick={atMin ? undefined : () => setQty(id, quantity - 1)}
              className={STEP}
            >
              <svg aria-hidden viewBox="0 0 16 16" className="size-4 fill-none stroke-current" strokeWidth={1.8} strokeLinecap="round">
                <path d="M3.5 8h9" />
              </svg>
            </button>
            <span className="min-w-6 text-center font-body text-[0.9375rem] font-semibold tabular-nums">{quantity}</span>
            <button
              type="button"
              aria-label={`Increase quantity of ${name}`}
              aria-disabled={atMax || undefined}
              onClick={atMax ? undefined : () => setQty(id, quantity + 1)}
              className={STEP}
            >
              <svg aria-hidden viewBox="0 0 16 16" className="size-4 fill-none stroke-current" strokeWidth={1.8} strokeLinecap="round">
                <path d="M3.5 8h9M8 3.5v9" />
              </svg>
            </button>
          </div>
          <Link
            href={`/${config.product}?edit=${encodeURIComponent(id)}`}
            onClick={onEdit}
            aria-label={`Edit ${name}`}
            className={`${TEXT_BUTTON} text-espresso underline decoration-espresso/25 underline-offset-4`}
          >
            Edit
          </Link>
          <button
            type="button"
            onClick={() => onRemove(id)}
            aria-label={`Remove ${name}`}
            className={`${TEXT_BUTTON} text-tomato`}
          >
            Remove
          </button>
        </div>
      </div>
    </article>
  );
}
