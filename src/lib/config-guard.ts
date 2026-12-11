import {
  BUNS, BURGER_CHEESES, BURGER_SAUCES, CRUSTS, MAX_BURGER_SAUCES, PATTIES, PIZZA_CHEESES, PIZZA_SIZES,
  PIZZA_TOPPINGS, SAUCES, VEGS,
  type BurgerConfig, type ItemConfig, type Option, type PizzaConfig,
} from "./catalog";

/*
 * A small hand-written check of an item config, for the client (the saved cart). It accepts exactly what
 * `itemConfigSchema` in schemas.ts accepts, without shipping zod in every page's first-load bundle;
 * the server and the checkout form still validate with the zod schema.
 */

type Raw = Record<string, unknown>;

const PIZZA_KEYS = ["product", "size", "crust", "sauce", "cheese", "extraCheese", "toppings"] as const;
const BURGER_KEYS = ["product", "bun", "patty", "double", "cheese", "bacon", "veg", "sauces"] as const;

const isObject = (v: unknown): v is Raw => typeof v === "object" && v !== null && !Array.isArray(v);

/** Exactly these own keys, no more and no fewer (a strict object). */
const hasExactKeys = (o: Raw, keys: readonly string[]) => {
  const own = Object.keys(o);
  return own.length === keys.length && keys.every((k) => Object.hasOwn(o, k));
};

const isOneOf = <T extends string>(opts: Option<T>[], v: unknown): v is T =>
  typeof v === "string" && opts.some((o) => o.id === v);

/** An array of option ids with no duplicates. */
const isUniqueList = <T extends string>(opts: Option<T>[], v: unknown): v is T[] =>
  Array.isArray(v) && v.every((x) => isOneOf(opts, x)) && new Set(v).size === v.length;

function parsePizza(o: Raw): PizzaConfig | null {
  if (!hasExactKeys(o, PIZZA_KEYS)) return null;
  const { size, crust, sauce, cheese, extraCheese, toppings } = o;
  if (
    !isOneOf(PIZZA_SIZES, size) ||
    !isOneOf(CRUSTS, crust) ||
    !isOneOf(SAUCES, sauce) ||
    !isOneOf(PIZZA_CHEESES, cheese) ||
    typeof extraCheese !== "boolean" ||
    !isUniqueList(PIZZA_TOPPINGS, toppings)
  ) {
    return null;
  }
  return { product: "pizza", size, crust, sauce, cheese, extraCheese, toppings: [...toppings] };
}

function parseBurger(o: Raw): BurgerConfig | null {
  if (!hasExactKeys(o, BURGER_KEYS)) return null;
  const { bun, patty, double, cheese, bacon, veg, sauces } = o;
  if (
    !isOneOf(BUNS, bun) ||
    !isOneOf(PATTIES, patty) ||
    typeof double !== "boolean" ||
    !isOneOf(BURGER_CHEESES, cheese) ||
    typeof bacon !== "boolean" ||
    !isUniqueList(VEGS, veg) ||
    !isUniqueList(BURGER_SAUCES, sauces) ||
    sauces.length > MAX_BURGER_SAUCES
  ) {
    return null;
  }
  return { product: "burger", bun, patty, double, cheese, bacon, veg: [...veg], sauces: [...sauces] };
}

/** A fresh, valid copy of `raw` if it is a valid pizza or burger config, otherwise null. */
export function parseItemConfig(raw: unknown): ItemConfig | null {
  if (!isObject(raw)) return null;
  if (raw.product === "pizza") return parsePizza(raw);
  if (raw.product === "burger") return parseBurger(raw);
  return null;
}
