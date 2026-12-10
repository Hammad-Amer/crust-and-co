"use client";

import { FREE_DELIVERY_FROM_CENTS } from "@/lib/catalog";
import { formatPrice, orderTotals } from "@/lib/pricing";
import { cartLines, useCart } from "@/store/cart";

/**
 * Subtotal, delivery and total for the current cart. Reads the store, so render it only once the cart has
 * hydrated. The total is announced politely when it changes.
 */
export default function CartSummary({ fulfilment }: { fulfilment: "pickup" | "delivery" }) {
  const items = useCart((s) => s.items);
  const { subtotalCents, deliveryFeeCents, totalCents } = orderTotals(cartLines(items), fulfilment);
  const shortBy = FREE_DELIVERY_FROM_CENTS - subtotalCents;

  return (
    <div className="font-body text-[0.9375rem] text-espresso">
      <dl className="grid grid-cols-[1fr_auto] gap-y-1.5">
        <dt className="text-espresso/75">Subtotal</dt>
        <dd className="text-right tabular-nums">{formatPrice(subtotalCents)}</dd>
        <dt className="text-espresso/75">{fulfilment === "delivery" ? "Delivery fee" : "Pickup"}</dt>
        <dd className="text-right tabular-nums">{deliveryFeeCents > 0 ? formatPrice(deliveryFeeCents) : "Free"}</dd>
      </dl>
      {fulfilment === "delivery" && shortBy > 0 && (
        <p className="mt-2 text-sm text-basil">Add {formatPrice(shortBy)} more for free delivery</p>
      )}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="mt-3 flex items-baseline justify-between border-t border-espresso/12 pt-3"
      >
        <span className="font-medium">Total</span>
        <span className="font-display text-[1.625rem] italic leading-none tabular-nums">{formatPrice(totalCents)}</span>
      </div>
    </div>
  );
}
