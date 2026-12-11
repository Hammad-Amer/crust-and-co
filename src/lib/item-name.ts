import { PIZZA_SIZES, type ItemConfig } from "./catalog";

/** Short product name for a line, e.g. "Large pizza" or "Double beef burger". */
export function itemName(c: ItemConfig): string {
  if (c.product === "pizza") {
    const size = PIZZA_SIZES.find((s) => s.id === c.size)?.label.split(" ")[0] ?? "";
    return `${size} pizza`.trim();
  }
  const name = `${c.double ? "Double " : ""}${c.patty} burger`;
  return name[0].toUpperCase() + name.slice(1);
}
