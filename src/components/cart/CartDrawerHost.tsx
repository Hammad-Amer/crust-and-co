"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { loadMotionFeatures } from "@/components/motion/load-features";
import { useCartHydrated } from "@/store/cart";
import { useUI } from "@/store/ui";

// The drawer (with the previews and motion) stays out of the first-load bundle. It mounts, closed, on the first
// sign of intent (CartButton hover/focus/touch), so the lazy component has resolved by the time of the click.
// `loading` gives it its own Suspense boundary: if it does suspend, only the drawer waits, never this host.
const CartDrawer = dynamic(() => import("./CartDrawer"), { loading: () => null });

/** Mounted once in the root layout: owns the drawer's lifecycle and closes it when the route changes. */
export default function CartDrawerHost() {
  const open = useUI((s) => s.cartOpen);
  const warm = useUI((s) => s.cartWarm);
  const closeCart = useUI((s) => s.closeCart);
  const pathname = usePathname();
  // Settles on page load, so the drawer opens straight onto the lines rather than a skeleton.
  const hydrated = useCartHydrated();

  // Fetch the sheets' animation code alongside the drawer's own chunk, not after it: on the first sign of
  // intent, or anyway once the page has loaded and the browser is idle, so a sheet never waits on it.
  useEffect(() => {
    if (warm) void loadMotionFeatures();
  }, [warm]);
  useEffect(() => {
    const load = () => void loadMotionFeatures();
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(load, { timeout: 5000 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(load, 3000);
    return () => clearTimeout(id);
  }, []);

  // Close only when the pathname actually changes: not on mount, nor when effects re-run (StrictMode, a reveal).
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    closeCart();
  }, [pathname, closeCart]);

  return warm ? <CartDrawer open={open} onClose={closeCart} hydrated={hydrated} /> : null;
}
