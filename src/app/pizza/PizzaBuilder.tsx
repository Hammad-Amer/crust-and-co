"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import BuilderShell from "@/components/builder/BuilderShell";
import PizzaOptions from "@/components/pizza/PizzaOptions";
import PizzaPreview from "@/components/pizza/PizzaPreview";
import Toast, { type ToastMessage } from "@/components/Toast";
import { DEALS, DEFAULT_PIZZA, type DealId, type PizzaConfig } from "@/lib/catalog";
import { describe, formatPrice, linePrice } from "@/lib/pricing";
import { configFromSearch, configToSearch, dealFromSearch } from "@/lib/url-config";
import { useCart, useCartHydrated } from "@/store/cart";

const CONFIG_KEYS = ["size", "crust", "sauce", "cheese", "x", "top"];
/** What each deal's core needs, for the "Deal removed" note. */
const DEAL_NEEDS: Partial<Record<DealId, string>> = { "pepperoni-classic": "Large + Pepperoni" };

interface Initial {
  config: PizzaConfig;
  dealId?: DealId;
  editId?: string;
}

/** URL → state: the config params, else a deal's preset when `?deal=` is given; plus `?edit=<cart id>`. */
function initialFromSearch(search: string): Initial {
  const params = new URLSearchParams(search);
  let config = configFromSearch("pizza", params);
  let dealId: DealId | undefined;
  const deal = dealFromSearch(params);
  const preset = deal ? DEALS[deal].preset : undefined;
  if (deal && preset?.product === "pizza") {
    if (!CONFIG_KEYS.some((k) => params.has(k))) config = { ...preset, toppings: [...preset.toppings] };
    if (linePrice(config, deal).dealApplied) dealId = deal;
  }
  return { config, dealId, editId: params.get("edit") || undefined };
}

function searchFor(config: PizzaConfig, dealId?: DealId, editId?: string): string {
  const params = [configToSearch(config)];
  if (dealId) params.push(`deal=${dealId}`);
  if (editId) params.push(`edit=${encodeURIComponent(editId)}`);
  return params.filter(Boolean).join("&");
}

export default function PizzaBuilder({ search }: { search: string }) {
  const router = useRouter();
  const [initial] = useState(() => initialFromSearch(search));
  const [config, setConfig] = useState<PizzaConfig>(initial.config);
  const [dealId, setDealId] = useState<DealId | undefined>(initial.dealId);
  const [edit, setEdit] = useState({ id: initial.editId, resolved: !initial.editId });
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastId = useRef(0);

  const hydrated = useCartHydrated();
  const items = useCart((s) => s.items);
  const add = useCart((s) => s.add);
  const update = useCart((s) => s.update);

  // `?edit=<id>`: once the persisted cart has loaded, adopt that item's choices (or fall back to a new build).
  if (!edit.resolved && hydrated) {
    const item = items.find((i) => i.id === edit.id);
    const pizza = item?.config.product === "pizza" ? item.config : undefined;
    setEdit({ id: pizza ? edit.id : undefined, resolved: true });
    if (item && pizza) {
      setConfig(pizza);
      setDealId(item.dealId && linePrice(pizza, item.dealId).dealApplied ? item.dealId : undefined);
    }
  }

  // Mirror the build into the URL. replaceState (not router.replace) keeps this a pure client update:
  // no server round trip per tap, and Next keeps its router in sync with the new URL.
  useEffect(() => {
    const qs = searchFor(config, dealId, edit.id);
    const target = qs ? `?${qs}` : "";
    if (window.location.search !== target) {
      window.history.replaceState(null, "", target || window.location.pathname);
    }
  }, [config, dealId, edit.id]);

  const showToast = (message: string, action?: ToastMessage["action"]) => {
    toastId.current += 1;
    setToast({ id: toastId.current, message, action });
  };
  const hideToast = useCallback(() => setToast(null), []);

  const change = (next: PizzaConfig) => {
    setConfig(next);
    if (dealId && !linePrice(next, dealId).dealApplied) {
      setDealId(undefined);
      showToast(`Deal removed: needs ${DEAL_NEEDS[dealId] ?? DEALS[dealId].title}`);
    }
  };

  const price = linePrice(config, dealId);
  const totalCents = price.unitCents - price.discountCents;
  // Edit copy only once the cart has confirmed the item exists, so an unknown ?edit id never flashes it.
  const editing = edit.resolved && Boolean(edit.id);

  const onAdd = () => {
    const appliedDeal = price.dealApplied ? dealId : undefined;
    if (editing && edit.id) {
      update(edit.id, config, appliedDeal);
      router.push("/cart");
      return;
    }
    add(config, appliedDeal);
    setConfig(DEFAULT_PIZZA);
    setDealId(undefined);
    showToast("Added to cart", { href: "/cart", label: "View cart" });
  };

  return (
    <BuilderShell
      preview={<PizzaPreview config={config} />}
      totalCents={totalCents}
      discountCents={price.discountCents}
      ctaLabel={editing ? "Update item" : `Add to cart · ${formatPrice(totalCents)}`}
      onAdd={onAdd}
      dealTitle={price.dealApplied && dealId ? DEALS[dealId].title : undefined}
      ctaDisabled={!edit.resolved}
    >
      <h1 className="font-display text-[2rem] italic leading-tight text-espresso">
        {editing ? "Edit your pizza" : "Build your pizza"}
      </h1>
      <p className="mt-1 max-w-[60ch] font-body text-sm text-espresso/70">{describe(config)}</p>
      <PizzaOptions config={config} onChange={change} />
      <Toast toast={toast} onDone={hideToast} />
    </BuilderShell>
  );
}
