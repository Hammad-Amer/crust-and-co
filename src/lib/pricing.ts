import {
  BURGER_BACON_CENTS, BURGER_BASE_CENTS, BURGER_CHEESES, BURGER_DOUBLE_CENTS, BURGER_SAUCES,
  BUNS, CRUSTS, DEALS, DELIVERY_FEE_CENTS, EXTRA_CHEESE_CENTS, FREE_DELIVERY_FROM_CENTS,
  PIZZA_CHEESES, PIZZA_SIZES, PIZZA_TOPPINGS, SAUCES, VEGS,
  type BurgerConfig, type Cents, type DealId, type ItemConfig, type Option, type PizzaConfig,
} from "./catalog";

const find = <T extends string>(opts: Option<T>[], id: T): Option<T> => {
  const o = opts.find((x) => x.id === id);
  if (!o) throw new Error(`Unknown option: ${id}`);
  return o;
};

function pizzaPrice(c: PizzaConfig): Cents {
  let total = find(PIZZA_SIZES, c.size).priceCents + find(CRUSTS, c.crust).priceCents;
  if (c.cheese !== "none" && c.extraCheese) total += EXTRA_CHEESE_CENTS;
  for (const t of c.toppings) total += find(PIZZA_TOPPINGS, t).priceCents;
  return total;
}

function burgerPrice(c: BurgerConfig): Cents {
  let total = BURGER_BASE_CENTS;
  if (c.double) total += BURGER_DOUBLE_CENTS;
  total += find(BURGER_CHEESES, c.cheese).priceCents * (c.double ? 2 : 1);
  if (c.bacon) total += BURGER_BACON_CENTS;
  return total;
}

export function priceOf(c: ItemConfig): Cents {
  return c.product === "pizza" ? pizzaPrice(c) : burgerPrice(c);
}

export function linePrice(
  c: ItemConfig,
  dealId?: DealId,
): { unitCents: Cents; discountCents: Cents; dealApplied: boolean } {
  const unitCents = priceOf(c);
  const deal = dealId ? DEALS[dealId] : undefined;
  if (deal && deal.qualifies(c)) {
    // Never more than the item costs, so a line can't go below zero.
    const discountCents = Math.max(0, Math.min(unitCents, priceOf(deal.preset) - deal.priceCents));
    return { unitCents, discountCents, dealApplied: true };
  }
  return { unitCents, discountCents: 0, dealApplied: false };
}

const TOPPING_NAMES: Record<string, string> = { olive: "Olives", jalapeno: "Jalapeños", corn: "Sweet corn" };

export function describe(c: ItemConfig): string {
  if (c.product === "pizza") {
    const parts = [
      find(PIZZA_SIZES, c.size).label,
      find(CRUSTS, c.crust).label,
      find(SAUCES, c.sauce).label,
      c.cheese === "none"
        ? "No cheese"
        : find(PIZZA_CHEESES, c.cheese).label + (c.extraCheese ? " (extra)" : ""),
    ];
    if (c.toppings.length)
      parts.push(c.toppings.map((t) => TOPPING_NAMES[t] ?? find(PIZZA_TOPPINGS, t).label).join(", "));
    return parts.join(" · ");
  }
  const patty = c.patty;
  const parts = [
    `${find(BUNS, c.bun).label} bun`,
    c.double ? `Double ${patty}` : patty[0].toUpperCase() + patty.slice(1),
  ];
  if (c.cheese !== "none") parts.push(find(BURGER_CHEESES, c.cheese).label);
  if (c.bacon) parts.push("Bacon");
  if (c.veg.length) parts.push(c.veg.map((v) => find(VEGS, v).label).join(", "));
  if (c.sauces.length) parts.push(c.sauces.map((s) => find(BURGER_SAUCES, s).label).join(" & "));
  return parts.join(" · ");
}

export function orderTotals(
  lines: { unitCents: Cents; discountCents: Cents; quantity: number }[],
  fulfilment: "pickup" | "delivery",
): { subtotalCents: Cents; deliveryFeeCents: Cents; totalCents: Cents } {
  const subtotalCents = lines.reduce((s, l) => s + (l.unitCents - l.discountCents) * l.quantity, 0);
  const deliveryFeeCents =
    fulfilment === "delivery" && subtotalCents < FREE_DELIVERY_FROM_CENTS ? DELIVERY_FEE_CENTS : 0;
  return { subtotalCents, deliveryFeeCents, totalCents: subtotalCents + deliveryFeeCents };
}

export function formatPrice(c: Cents): string {
  return `$${(c / 100).toFixed(2)}`;
}
