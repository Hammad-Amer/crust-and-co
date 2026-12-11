"use client";

import BuilderShell from "@/components/builder/BuilderShell";
import MotionProvider from "@/components/motion/MotionProvider";
import { useBuilderCart } from "@/components/builder/useBuilderCart";
import PizzaOptions from "@/components/pizza/PizzaOptions";
import PizzaPreview from "@/components/pizza/PizzaPreview";
import Toast from "@/components/Toast";
import { DEFAULT_PIZZA, type PizzaConfig } from "@/lib/catalog";
import { describe } from "@/lib/pricing";
import { configFromSearch } from "@/lib/url-config";

const CONFIG_KEYS = ["size", "crust", "sauce", "cheese", "x", "top"];
const parse = (params: URLSearchParams) => configFromSearch("pizza", params);

export default function PizzaBuilder({ search }: { search: string }) {
  const { config, change, editing, toast, hideToast, shell } = useBuilderCart<PizzaConfig>({
    product: "pizza",
    search,
    defaults: DEFAULT_PIZZA,
    parse,
    configKeys: CONFIG_KEYS,
  });

  return (
    <MotionProvider>
      <BuilderShell preview={<PizzaPreview config={config} />} {...shell}>
        <h1 className="font-display text-[2rem] italic leading-tight text-espresso">
          {editing ? "Edit your pizza" : "Build your pizza"}
        </h1>
        <p className="mt-1 max-w-[60ch] font-body text-sm text-espresso/70">{describe(config)}</p>
        <PizzaOptions config={config} onChange={change} />
        <Toast toast={toast} onDone={hideToast} />
      </BuilderShell>
    </MotionProvider>
  );
}
