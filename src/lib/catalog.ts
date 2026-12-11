export type Cents = number;

export type PizzaSize = "S" | "M" | "L";
export type Crust = "classic" | "thin" | "stuffed";
export type Sauce = "none" | "tomato" | "bbq" | "garlic" | "pesto";
export type PizzaCheese = "none" | "mozzarella" | "cheddar";
export type PizzaTopping =
  | "pepperoni" | "sausage" | "chicken" | "mushroom" | "green-pepper"
  | "red-onion" | "olive" | "jalapeno" | "corn" | "basil";

export interface PizzaConfig {
  product: "pizza";
  size: PizzaSize;
  crust: Crust;
  sauce: Sauce;
  cheese: PizzaCheese;
  extraCheese: boolean;
  toppings: PizzaTopping[];
}

export type Bun = "brioche" | "sesame";
export type Patty = "beef" | "chicken" | "veggie";
export type BurgerCheese = "none" | "cheddar" | "swiss";
export type Veg = "lettuce" | "tomato" | "onion" | "pickles" | "jalapenos";
export type BurgerSauce = "ketchup" | "mayo" | "bbq" | "house";

export interface BurgerConfig {
  product: "burger";
  bun: Bun;
  patty: Patty;
  double: boolean;
  cheese: BurgerCheese;
  bacon: boolean;
  veg: Veg[];
  sauces: BurgerSauce[];
}

export type ItemConfig = PizzaConfig | BurgerConfig;
export type DealId = "pepperoni-classic" | "double-smash";

export interface Option<T extends string> {
  id: T;
  label: string;
  priceCents: Cents;
  /** Food asset key resolved by src/lib/food.ts */
  image?: string;
}

export interface Deal {
  id: DealId;
  title: string;
  blurb: string;
  priceCents: Cents;
  preset: ItemConfig;
  qualifies: (c: ItemConfig) => boolean;
}

export const BURGER_BASE_CENTS = 890;
export const MAX_BURGER_SAUCES = 2;
export const DELIVERY_FEE_CENTS = 299;
export const FREE_DELIVERY_FROM_CENTS = 3000;
export const EXTRA_CHEESE_CENTS = 150;
export const BURGER_DOUBLE_CENTS = 300;
export const BURGER_CHEESE_SLICE_CENTS = 100;
export const BURGER_BACON_CENTS = 150;

export const PIZZA_SIZES: Option<PizzaSize>[] = [
  { id: "S", label: "Small 10″", priceCents: 990 },
  { id: "M", label: "Medium 12″", priceCents: 1290 },
  { id: "L", label: "Large 14″", priceCents: 1590 },
];

export const SIZE_SCALE: Record<PizzaSize, number> = { S: 0.82, M: 0.91, L: 1 };

export const CRUSTS: Option<Crust>[] = [
  { id: "classic", label: "Classic", priceCents: 0, image: "crust-classic" },
  { id: "thin", label: "Thin", priceCents: 0, image: "crust-thin" },
  { id: "stuffed", label: "Stuffed crust", priceCents: 200, image: "crust-stuffed" },
];

export const SAUCES: Option<Sauce>[] = [
  { id: "none", label: "No sauce", priceCents: 0 },
  { id: "tomato", label: "Tomato", priceCents: 0, image: "sauce-tomato" },
  { id: "bbq", label: "BBQ", priceCents: 0, image: "sauce-bbq" },
  { id: "garlic", label: "Garlic white", priceCents: 0, image: "sauce-garlic" },
  { id: "pesto", label: "Pesto", priceCents: 0, image: "sauce-pesto" },
];

export const PIZZA_CHEESES: Option<PizzaCheese>[] = [
  { id: "none", label: "No cheese", priceCents: 0 },
  { id: "mozzarella", label: "Mozzarella", priceCents: 0, image: "cheese-mozzarella" },
  { id: "cheddar", label: "Cheddar blend", priceCents: 0, image: "cheese-cheddar" },
];

export const PIZZA_TOPPINGS: Option<PizzaTopping>[] = [
  { id: "pepperoni", label: "Pepperoni", priceCents: 175, image: "top-pepperoni" },
  { id: "sausage", label: "Italian sausage", priceCents: 175, image: "top-sausage" },
  { id: "chicken", label: "Grilled chicken", priceCents: 175, image: "top-chicken" },
  { id: "mushroom", label: "Mushroom", priceCents: 125, image: "top-mushroom" },
  { id: "green-pepper", label: "Green pepper", priceCents: 125, image: "top-green-pepper" },
  { id: "red-onion", label: "Red onion", priceCents: 125, image: "top-red-onion" },
  { id: "olive", label: "Black olive", priceCents: 125, image: "top-olive" },
  { id: "jalapeno", label: "Jalapeño", priceCents: 125, image: "top-jalapeno" },
  { id: "corn", label: "Sweet corn", priceCents: 125, image: "top-corn" },
  { id: "basil", label: "Fresh basil", priceCents: 125, image: "top-basil" },
];

export const MEAT_TOPPINGS: PizzaTopping[] = ["pepperoni", "sausage", "chicken"];

export const BUNS: Option<Bun>[] = [
  { id: "brioche", label: "Brioche", priceCents: 0, image: "bun-brioche-top" },
  { id: "sesame", label: "Sesame", priceCents: 0, image: "bun-sesame-top" },
];

export const PATTIES: Option<Patty>[] = [
  { id: "beef", label: "Beef", priceCents: 0, image: "patty-beef" },
  { id: "chicken", label: "Crispy chicken", priceCents: 0, image: "patty-chicken" },
  { id: "veggie", label: "Veggie", priceCents: 0, image: "patty-veggie" },
];

export const BURGER_CHEESES: Option<BurgerCheese>[] = [
  { id: "none", label: "No cheese", priceCents: 0 },
  { id: "cheddar", label: "Cheddar", priceCents: BURGER_CHEESE_SLICE_CENTS, image: "cheese-cheddar-slice" },
  { id: "swiss", label: "Swiss", priceCents: BURGER_CHEESE_SLICE_CENTS, image: "cheese-swiss-slice" },
];

export const VEGS: Option<Veg>[] = [
  { id: "lettuce", label: "Lettuce", priceCents: 0, image: "lettuce" },
  { id: "tomato", label: "Tomato", priceCents: 0, image: "tomato" },
  { id: "onion", label: "Onion", priceCents: 0, image: "onion" },
  { id: "pickles", label: "Pickles", priceCents: 0, image: "pickles" },
  { id: "jalapenos", label: "Jalapeños", priceCents: 0, image: "jalapenos" },
];

export const BURGER_SAUCES: Option<BurgerSauce>[] = [
  { id: "ketchup", label: "Ketchup", priceCents: 0 },
  { id: "mayo", label: "Mayo", priceCents: 0 },
  { id: "bbq", label: "BBQ", priceCents: 0 },
  { id: "house", label: "House sauce", priceCents: 0 },
];

/** The one set of sauce tones: the preview draws the drips in them and the option chips use them as swatches. */
export const BURGER_SAUCE_COLOURS: Record<BurgerSauce, string> = {
  ketchup: "#B3261E",
  mayo: "#F4EBD0",
  bbq: "#5A2A14",
  house: "#E89A3C",
};

export const DEFAULT_PIZZA: PizzaConfig = {
  product: "pizza",
  size: "M",
  crust: "classic",
  sauce: "none",
  cheese: "none",
  extraCheese: false,
  toppings: [],
};

export const DEFAULT_BURGER: BurgerConfig = {
  product: "burger",
  bun: "brioche",
  patty: "beef",
  double: false,
  cheese: "none",
  bacon: false,
  veg: [],
  sauces: [],
};

export const DEALS: Record<DealId, Deal> = {
  "pepperoni-classic": {
    id: "pepperoni-classic",
    title: "Pepperoni Classic",
    blurb: "Large pepperoni, classic crust — weekend favourite",
    priceCents: 1390,
    preset: {
      product: "pizza",
      size: "L",
      crust: "classic",
      sauce: "tomato",
      cheese: "mozzarella",
      extraCheese: false,
      toppings: ["pepperoni"],
    },
    qualifies: (c) =>
      c.product === "pizza" && c.size === "L" && c.toppings.includes("pepperoni"),
  },
  "double-smash": {
    id: "double-smash",
    title: "Double Smash",
    blurb: "Double beef, double cheddar, house sauce",
    priceCents: 1090,
    preset: {
      product: "burger",
      bun: "sesame",
      patty: "beef",
      double: true,
      cheese: "cheddar",
      bacon: false,
      veg: ["lettuce", "pickles", "onion"],
      sauces: ["house"],
    },
    qualifies: (c) =>
      c.product === "burger" && c.patty === "beef" && c.double && c.cheese === "cheddar",
  },
};
