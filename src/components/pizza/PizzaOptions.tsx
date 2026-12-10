import Chip from "@/components/builder/Chip";
import OptionGroup from "@/components/builder/OptionGroup";
import {
  CRUSTS, EXTRA_CHEESE_CENTS, PIZZA_CHEESES, PIZZA_SIZES, PIZZA_TOPPINGS, SAUCES,
  type PizzaConfig, type PizzaTopping,
} from "@/lib/catalog";

interface PizzaOptionsProps {
  config: PizzaConfig;
  onChange: (next: PizzaConfig) => void;
}

/** The pizza option groups, in order: Size, Crust, Sauce, Cheese (+ Extra cheese), Toppings. */
export default function PizzaOptions({ config, onChange }: PizzaOptionsProps) {
  const set = (patch: Partial<PizzaConfig>) => onChange({ ...config, ...patch });
  const toggleTopping = (t: PizzaTopping) =>
    set({
      toppings: config.toppings.includes(t)
        ? config.toppings.filter((x) => x !== t)
        : [...config.toppings, t],
    });

  return (
    <>
      <OptionGroup title="Size">
        {PIZZA_SIZES.map((o) => (
          <Chip
            key={o.id}
            selected={config.size === o.id}
            onClick={() => set({ size: o.id })}
            label={o.label}
            priceCents={o.priceCents}
            priceMode="absolute"
          />
        ))}
      </OptionGroup>

      <OptionGroup title="Crust">
        {CRUSTS.map((o) => (
          <Chip
            key={o.id}
            selected={config.crust === o.id}
            onClick={() => set({ crust: o.id })}
            label={o.label}
            priceCents={o.priceCents}
            image={o.image}
          />
        ))}
      </OptionGroup>

      <OptionGroup title="Sauce" hint="Included">
        {SAUCES.map((o) => (
          <Chip
            key={o.id}
            selected={config.sauce === o.id}
            onClick={() => set({ sauce: o.id })}
            label={o.label}
            image={o.image}
            thumb
          />
        ))}
      </OptionGroup>

      <OptionGroup title="Cheese" hint="Included">
        {PIZZA_CHEESES.map((o) => (
          <Chip
            key={o.id}
            selected={config.cheese === o.id}
            onClick={() =>
              set(o.id === "none" ? { cheese: o.id, extraCheese: false } : { cheese: o.id })
            }
            label={o.label}
            image={o.image}
            thumb
          />
        ))}
        <Chip
          selected={config.cheese !== "none" && config.extraCheese}
          disabled={config.cheese === "none"}
          onClick={() => set({ extraCheese: !config.extraCheese })}
          label="Extra cheese"
          priceCents={EXTRA_CHEESE_CENTS}
        />
      </OptionGroup>

      <OptionGroup title="Toppings" hint="Add as many as you like">
        {PIZZA_TOPPINGS.map((o) => (
          <Chip
            key={o.id}
            selected={config.toppings.includes(o.id)}
            onClick={() => toggleTopping(o.id)}
            label={o.label}
            priceCents={o.priceCents}
            image={o.image}
          />
        ))}
      </OptionGroup>
    </>
  );
}
