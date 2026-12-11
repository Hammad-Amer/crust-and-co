import { z } from "zod";
import { MAX_BURGER_SAUCES } from "./catalog";

/** A phone number has at least this many digits, whatever separators it uses. */
const MIN_PHONE_DIGITS = 7;

const unique = <T extends z.ZodType>(item: T) =>
  z.array(item).refine((a) => new Set(a).size === a.length, "Duplicates not allowed");

export const pizzaConfigSchema = z.strictObject({
  product: z.literal("pizza"),
  size: z.enum(["S", "M", "L"]),
  crust: z.enum(["classic", "thin", "stuffed"]),
  sauce: z.enum(["none", "tomato", "bbq", "garlic", "pesto"]),
  cheese: z.enum(["none", "mozzarella", "cheddar"]),
  extraCheese: z.boolean(),
  toppings: unique(
    z.enum(["pepperoni", "sausage", "chicken", "mushroom", "green-pepper",
      "red-onion", "olive", "jalapeno", "corn", "basil"]),
  ),
});

export const burgerConfigSchema = z.strictObject({
  product: z.literal("burger"),
  bun: z.enum(["brioche", "sesame"]),
  patty: z.enum(["beef", "chicken", "veggie"]),
  double: z.boolean(),
  cheese: z.enum(["none", "cheddar", "swiss"]),
  bacon: z.boolean(),
  veg: unique(z.enum(["lettuce", "tomato", "onion", "pickles", "jalapenos"])),
  sauces: unique(z.enum(["ketchup", "mayo", "bbq", "house"])).refine(
    (a) => a.length <= MAX_BURGER_SAUCES,
    `At most ${MAX_BURGER_SAUCES} sauces`,
  ),
});

export const itemConfigSchema = z.discriminatedUnion("product", [pizzaConfigSchema, burgerConfigSchema]);

export const orderRequestSchema = z
  .strictObject({
    clientOrderId: z.uuid(),
    customer: z.strictObject({
      name: z.string().trim().min(1).max(60),
      phone: z
        .string()
        .min(7)
        .max(20)
        .regex(/^[0-9\s+\-()]+$/, "Invalid phone number")
        .refine((v) => (v.match(/\d/g)?.length ?? 0) >= MIN_PHONE_DIGITS, "Invalid phone number"),
    }),
    fulfilment: z.enum(["pickup", "delivery"]),
    address: z.string().trim().max(200).optional(),
    note: z.string().max(300).optional(),
    items: z
      .array(
        z.strictObject({
          config: itemConfigSchema,
          dealId: z.enum(["pepperoni-classic", "double-smash"]).optional(),
          quantity: z.number().int().min(1).max(20),
        }),
      )
      .min(1)
      .max(30),
  })
  .superRefine((o, ctx) => {
    if (o.fulfilment === "delivery" && (o.address?.length ?? 0) < 5) {
      ctx.addIssue({ code: "custom", path: ["address"], message: "Delivery address is required" });
    }
  });

export type OrderRequest = z.infer<typeof orderRequestSchema>;
