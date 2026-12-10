import Chip from "@/components/builder/Chip";
import OptionGroup from "@/components/builder/OptionGroup";
import {
  BUNS, BURGER_BACON_CENTS, BURGER_CHEESES, BURGER_DOUBLE_CENTS, BURGER_SAUCES, MAX_BURGER_SAUCES, PATTIES, VEGS,
  type BurgerConfig, type BurgerSauce, type Option, type Veg,
} from "@/lib/catalog";
import { hasFood } from "@/lib/food";
import { formatPrice } from "@/lib/pricing";

interface BurgerOptionsProps {
  config: BurgerConfig;
  onChange: (next: BurgerConfig) => void;
}

/** Same tones the preview draws the sauces in. */
const SAUCE_SWATCH: Record<BurgerSauce, string> = {
  ketchup: "#B3261E",
  mayo: "#F4EBD0",
  bbq: "#5A2A14",
  house: "#E89A3C",
};

/**
 * Thumbnails only when every pictured option in the group has its photo, so a group never mixes a photo
 * with an empty slot. (Most burger photos arrive later; until then these groups are text chips.)
 */
function thumbsFor<T extends string>(opts: Option<T>[]): (o: Option<T>) => string | undefined {
  const pictured = opts.filter((o) => o.image);
  const ready = pictured.length > 0 && pictured.every((o) => hasFood(o.image!));
  return (o) => (ready ? o.image : undefined);
}

const bunThumb = thumbsFor(BUNS);
const pattyThumb = thumbsFor(PATTIES);
const cheeseThumb = thumbsFor(BURGER_CHEESES);
const vegThumb = thumbsFor(VEGS);
const baconThumb = hasFood("bacon") ? "bacon" : undefined;

/** The burger option groups, in order: Bun, Patty (+ Single/Double), Cheese, Extras, Veg, Sauces. */
export default function BurgerOptions({ config, onChange }: BurgerOptionsProps) {
  const set = (patch: Partial<BurgerConfig>) => onChange({ ...config, ...patch });
  const toggleVeg = (v: Veg) =>
    set({ veg: config.veg.includes(v) ? config.veg.filter((x) => x !== v) : [...config.veg, v] });
  const toggleSauce = (s: BurgerSauce) => {
    if (config.sauces.includes(s)) set({ sauces: config.sauces.filter((x) => x !== s) });
    else if (config.sauces.length < MAX_BURGER_SAUCES) set({ sauces: [...config.sauces, s] });
  };
  const slices = config.double ? 2 : 1;
  const sauceFull = config.sauces.length >= MAX_BURGER_SAUCES;

  return (
    <>
      <OptionGroup title="Bun">
        {BUNS.map((o) => (
          <Chip
            key={o.id}
            selected={config.bun === o.id}
            onClick={() => set({ bun: o.id })}
            label={o.label}
            image={bunThumb(o)}
          />
        ))}
      </OptionGroup>

      <OptionGroup title="Patty">
        <PattyCount double={config.double} onChange={(double) => set({ double })} />
        {PATTIES.map((o) => (
          <Chip
            key={o.id}
            selected={config.patty === o.id}
            onClick={() => set({ patty: o.id })}
            label={o.label}
            image={pattyThumb(o)}
          />
        ))}
      </OptionGroup>

      <OptionGroup title="Cheese" hint={config.double ? "A slice on each patty" : undefined}>
        {BURGER_CHEESES.map((o) => (
          <Chip
            key={o.id}
            selected={config.cheese === o.id}
            onClick={() => set({ cheese: o.id })}
            label={o.label}
            priceCents={o.priceCents * slices}
            image={cheeseThumb(o)}
          />
        ))}
      </OptionGroup>

      <OptionGroup title="Extras">
        <Chip
          selected={config.bacon}
          onClick={() => set({ bacon: !config.bacon })}
          label="Bacon"
          priceCents={BURGER_BACON_CENTS}
          image={baconThumb}
        />
      </OptionGroup>

      <OptionGroup title="Veg" hint="Included">
        {VEGS.map((o) => (
          <Chip
            key={o.id}
            selected={config.veg.includes(o.id)}
            onClick={() => toggleVeg(o.id)}
            label={o.label}
            image={vegThumb(o)}
          />
        ))}
      </OptionGroup>

      <OptionGroup title="Sauces" hint={`Pick up to ${MAX_BURGER_SAUCES}`}>
        {BURGER_SAUCES.map((o) => {
          const selected = config.sauces.includes(o.id);
          return (
            <Chip
              key={o.id}
              selected={selected}
              disabled={!selected && sauceFull}
              onClick={() => toggleSauce(o.id)}
              label={o.label}
              swatch={SAUCE_SWATCH[o.id]}
            />
          );
        })}
      </OptionGroup>
    </>
  );
}

/** Single / Double segmented control. The espresso thumb slides under the chosen half (transform only). */
function PattyCount({ double, onChange }: { double: boolean; onChange: (double: boolean) => void }) {
  const options = [
    { value: false, label: "Single", price: null },
    { value: true, label: "Double", price: `+${formatPrice(BURGER_DOUBLE_CENTS)}` },
  ];
  return (
    <div className="mb-1 basis-full">
      <div className="relative grid w-full max-w-xs grid-cols-2 rounded-full border border-espresso/12 bg-surface/55 p-1">
        <span
          aria-hidden
          className={[
            "absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-espresso shadow-[0_6px_14px_-8px_rgb(42_26_18/0.8)]",
            "transition-transform duration-200 ease-out motion-reduce:transition-none",
            double ? "translate-x-full" : "translate-x-0",
          ].join(" ")}
        />
        {options.map((o) => {
          const selected = double === o.value;
          return (
            <button
              key={o.label}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(o.value)}
              className={[
                "relative z-10 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-4 font-body text-[0.9375rem] font-medium",
                "transition-colors duration-150 motion-reduce:transition-none",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tomato",
                selected ? "text-cream" : "text-espresso",
              ].join(" ")}
            >
              {o.label}
              {o.price && (
                <span className={selected ? "font-normal text-cream/75" : "font-normal text-espresso/70"}>
                  {o.price}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
