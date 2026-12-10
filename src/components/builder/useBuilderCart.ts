"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ToastMessage } from "@/components/Toast";
import { DEALS, type DealId, type ItemConfig } from "@/lib/catalog";
import { formatPrice, linePrice } from "@/lib/pricing";
import { configToSearch, dealFromSearch } from "@/lib/url-config";
import { useCart, useCartHydrated } from "@/store/cart";

/** What each deal's core needs, for the "Deal removed" note. */
const DEAL_NEEDS: Record<DealId, string> = {
  "pepperoni-classic": "Large + Pepperoni",
  "double-smash": "Double beef + Cheddar",
};

interface BuilderOptions<C extends ItemConfig> {
  product: C["product"];
  /** The search string the server saw (no leading "?"). */
  search: string;
  defaults: C;
  /** Parses the config params; unknown values fall back to the defaults. */
  parse: (params: URLSearchParams) => C;
  /** Param names that make up a config: when any is present, a `?deal=` preset is not applied over them. */
  configKeys: string[];
}

interface Initial<C> {
  config: C;
  dealId?: DealId;
  editId?: string;
}

/** URL → state: the config params, else a deal's preset when `?deal=` is given; plus `?edit=<cart id>`. */
function initialFromSearch<C extends ItemConfig>({ product, search, parse, configKeys }: BuilderOptions<C>): Initial<C> {
  const params = new URLSearchParams(search);
  let config = parse(params);
  let dealId: DealId | undefined;
  const deal = dealFromSearch(params);
  const preset = deal ? DEALS[deal].preset : undefined;
  if (deal && preset?.product === product) {
    if (!configKeys.some((k) => params.has(k))) config = structuredClone(preset) as C;
    if (linePrice(config, deal).dealApplied) dealId = deal;
  }
  return { config, dealId, editId: params.get("edit") || undefined };
}

function searchFor(config: ItemConfig, dealId?: DealId, editId?: string): string {
  const params = [configToSearch(config)];
  if (dealId) params.push(`deal=${dealId}`);
  if (editId) params.push(`edit=${encodeURIComponent(editId)}`);
  return params.filter(Boolean).join("&");
}

/**
 * Builder state shared by the pizza and burger pages: the config (from the URL, a deal or a cart item being
 * edited), deal tracking with a "Deal removed" note, URL mirroring, the toast, and add / update to the cart.
 */
export function useBuilderCart<C extends ItemConfig>(options: BuilderOptions<C>) {
  const { product, defaults } = options;
  const router = useRouter();
  const [initial] = useState(() => initialFromSearch(options));
  const [config, setConfig] = useState<C>(initial.config);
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
    const own = item?.config.product === product ? (item.config as C) : undefined;
    setEdit({ id: own ? edit.id : undefined, resolved: true });
    if (item && own) {
      setConfig(own);
      setDealId(item.dealId && linePrice(own, item.dealId).dealApplied ? item.dealId : undefined);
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

  const change = (next: C) => {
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
    setConfig(defaults);
    setDealId(undefined);
    showToast("Added to cart", { href: "/cart", label: "View cart" });
  };

  return {
    config,
    change,
    editing,
    toast,
    hideToast,
    /** Props for BuilderShell's total, CTA and deal badge. */
    shell: {
      totalCents,
      discountCents: price.discountCents,
      ctaLabel: editing ? "Update item" : `Add to cart · ${formatPrice(totalCents)}`,
      onAdd,
      dealTitle: price.dealApplied && dealId ? DEALS[dealId].title : undefined,
      ctaDisabled: !edit.resolved,
    },
  };
}
