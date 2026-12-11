"use client";

import BuilderShell from "@/components/builder/BuilderShell";
import MotionProvider from "@/components/motion/MotionProvider";
import { useBuilderCart } from "@/components/builder/useBuilderCart";
import BurgerOptions from "@/components/burger/BurgerOptions";
import BurgerPreview from "@/components/burger/BurgerPreview";
import Toast from "@/components/Toast";
import { DEFAULT_BURGER, type BurgerConfig } from "@/lib/catalog";
import { describe } from "@/lib/pricing";
import { configFromSearch } from "@/lib/url-config";

const CONFIG_KEYS = ["bun", "patty", "dbl", "cheese", "bacon", "veg", "sauce"];
const parse = (params: URLSearchParams) => configFromSearch("burger", params);

export default function BurgerBuilder({ search }: { search: string }) {
  const { config, change, editing, toast, hideToast, shell } = useBuilderCart<BurgerConfig>({
    product: "burger",
    search,
    defaults: DEFAULT_BURGER,
    parse,
    configKeys: CONFIG_KEYS,
  });

  return (
    <MotionProvider>
      <BuilderShell preview={<BurgerPreview config={config} />} plate={false} {...shell}>
        <h1 className="font-display text-[2rem] italic leading-tight text-espresso">
          {editing ? "Edit your burger" : "Build your burger"}
        </h1>
        <p className="mt-1 max-w-[60ch] font-body text-sm text-espresso/70">{describe(config)}</p>
        <BurgerOptions config={config} onChange={change} />
        <Toast toast={toast} onDone={hideToast} />
      </BuilderShell>
    </MotionProvider>
  );
}
