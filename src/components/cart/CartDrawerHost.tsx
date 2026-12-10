"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useCartHydrated } from "@/store/cart";
import { useUI } from "@/store/ui";

// The drawer (with the previews and motion) is only needed once the cart is opened: keep it out of the
// first-load bundle and fetch it on intent (CartButton hover/focus/touch) or on the first open.
const loadDrawer = () => import("./CartDrawer");
const CartDrawer = dynamic(loadDrawer);

export const preloadCartDrawer = () => void loadDrawer();

/** Mounted once in the root layout: owns the drawer's lifecycle and closes it when the route changes. */
export default function CartDrawerHost() {
  const open = useUI((s) => s.cartOpen);
  const closeCart = useUI((s) => s.closeCart);
  const pathname = usePathname();
  // Settles on page load, so the drawer opens straight onto the lines rather than a skeleton.
  const hydrated = useCartHydrated();
  const [mounted, setMounted] = useState(false);
  if (open && !mounted) setMounted(true);

  useEffect(() => {
    closeCart();
  }, [pathname, closeCart]);

  return mounted ? <CartDrawer open={open} onClose={closeCart} hydrated={hydrated} /> : null;
}
