"use client";

import { useSyncExternalStore } from "react";

/**
 * Matches a media query after hydration. The server snapshot is always false, so the first client render
 * matches the server and anything device-specific only appears once mounted.
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
