import {
  BUNS, BURGER_CHEESES, BURGER_SAUCES, CRUSTS, DEALS, DEFAULT_BURGER, DEFAULT_PIZZA,
  MAX_BURGER_SAUCES, PATTIES, PIZZA_CHEESES, PIZZA_SIZES, PIZZA_TOPPINGS, SAUCES, VEGS,
  type BurgerConfig, type DealId, type ItemConfig, type Option, type PizzaConfig,
} from "./catalog";

/** Single value: must be one of the option ids, otherwise the fallback. */
function pick<T extends string>(opts: Option<T>[], raw: string | null, fallback: T): T {
  const hit = opts.find((o) => o.id === raw);
  return hit ? hit.id : fallback;
}

/** Comma list: unknown values dropped, duplicates removed, order kept. */
function pickList<T extends string>(opts: Option<T>[], raw: string | null, max = Infinity): T[] {
  if (!raw) return [];
  const out: T[] = [];
  for (const part of raw.split(",")) {
    const hit = opts.find((o) => o.id === part);
    if (hit && !out.includes(hit.id)) out.push(hit.id);
    if (out.length >= max) break;
  }
  return out;
}

const flag = (raw: string | null) => raw === "1";

export function configToSearch(c: ItemConfig): string {
  const parts: string[] = [];
  const set = (key: string, value: string, def: string) => {
    if (value !== def) parts.push(`${key}=${value}`);
  };
  if (c.product === "pizza") {
    const d = DEFAULT_PIZZA;
    set("size", c.size, d.size);
    set("crust", c.crust, d.crust);
    set("sauce", c.sauce, d.sauce);
    set("cheese", c.cheese, d.cheese);
    if (c.extraCheese) parts.push("x=1");
    if (c.toppings.length) parts.push(`top=${c.toppings.join(",")}`);
  } else {
    const d = DEFAULT_BURGER;
    set("bun", c.bun, d.bun);
    set("patty", c.patty, d.patty);
    if (c.double) parts.push("dbl=1");
    set("cheese", c.cheese, d.cheese);
    if (c.bacon) parts.push("bacon=1");
    if (c.veg.length) parts.push(`veg=${c.veg.join(",")}`);
    if (c.sauces.length) parts.push(`sauce=${c.sauces.join(",")}`);
  }
  return parts.join("&");
}

export function configFromSearch(product: "pizza", params: URLSearchParams): PizzaConfig;
export function configFromSearch(product: "burger", params: URLSearchParams): BurgerConfig;
export function configFromSearch(
  product: "pizza" | "burger",
  params: URLSearchParams,
): PizzaConfig | BurgerConfig {
  const get = (k: string) => params.get(k);
  if (product === "pizza") {
    const d = DEFAULT_PIZZA;
    return {
      product: "pizza",
      size: pick(PIZZA_SIZES, get("size"), d.size),
      crust: pick(CRUSTS, get("crust"), d.crust),
      sauce: pick(SAUCES, get("sauce"), d.sauce),
      cheese: pick(PIZZA_CHEESES, get("cheese"), d.cheese),
      extraCheese: flag(get("x")),
      toppings: pickList(PIZZA_TOPPINGS, get("top")),
    };
  }
  const d = DEFAULT_BURGER;
  return {
    product: "burger",
    bun: pick(BUNS, get("bun"), d.bun),
    patty: pick(PATTIES, get("patty"), d.patty),
    double: flag(get("dbl")),
    cheese: pick(BURGER_CHEESES, get("cheese"), d.cheese),
    bacon: flag(get("bacon")),
    veg: pickList(VEGS, get("veg")),
    sauces: pickList(BURGER_SAUCES, get("sauce"), MAX_BURGER_SAUCES),
  };
}

export function dealFromSearch(params: URLSearchParams): DealId | undefined {
  const raw = params.get("deal");
  return raw && Object.prototype.hasOwnProperty.call(DEALS, raw) ? (raw as DealId) : undefined;
}
