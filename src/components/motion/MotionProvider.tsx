"use client";

import type { ReactNode } from "react";
import { LazyMotion } from "motion/react";
import { loadMotionFeatures } from "./load-features";

/**
 * Wraps every part of the UI that animates with `m` components (the builders, cart, checkout and sheets).
 * Motion's animation, gesture and layout code stays out of the first-load bundle: `m` components render
 * their first frame without it, and it arrives in its own chunk right after hydration (or earlier, through
 * loadMotionFeatures). It is not in the root layout, so the home page loads no animation code until a sheet
 * is about to open.
 * `strict` makes a stray full-size `motion` component an error.
 */
export default function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={loadMotionFeatures} strict>
      {children}
    </LazyMotion>
  );
}
