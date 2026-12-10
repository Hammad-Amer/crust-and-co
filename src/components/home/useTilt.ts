"use client";

import { useEffect, useSyncExternalStore, type RefObject } from "react";
import { useMotionValue, useSpring, type MotionValue } from "motion/react";

/** Largest tilt on either axis, in degrees. */
const MAX_TILT = 8;
/** Degrees of device tilt (away from the resting angle) that reach MAX_TILT. */
const DEVICE_RANGE = 20;
/** How quickly the resting device angle follows the hand, per event: holding still settles back to flat. */
const BASELINE_DRIFT = 0.02;
/** No orientation reading within this time means the sensor isn't there: fall back to the idle float. */
const ORIENTATION_WAIT_MS = 1200;
const SPRING = { stiffness: 140, damping: 18, mass: 0.6 };

const clamp = (v: number) => Math.max(-1, Math.min(1, v));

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

/**
 * Gentle "3D" tilt for the element in `ref` (±8°), as spring-smoothed motion values for rotateX / rotateY.
 * - Fine pointers: follows the pointer across the element.
 * - Otherwise `deviceorientation`, where it works without a permission prompt (Android).
 * - Elsewhere (iOS, no sensor): sets `data-float` on the element; CSS runs a slow idle float under it.
 * - Reduced motion: stays at 0 and never floats.
 * `active` limits the sensor to the slide on screen.
 */
export function useTilt(
  ref: RefObject<HTMLElement | null>,
  active = true,
): { rotateX: MotionValue<number>; rotateY: MotionValue<number> } {
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rotateX = useSpring(rawX, SPRING);
  const rotateY = useSpring(rawY, SPRING);

  const reduce = useMediaQuery("(prefers-reduced-motion: reduce)");
  const finePointer = useMediaQuery("(hover: hover) and (pointer: fine)");

  useEffect(() => {
    const el = ref.current;
    const rest = () => {
      rawX.set(0);
      rawY.set(0);
    };
    if (!el || reduce) {
      rest();
      rotateX.jump(0);
      rotateY.jump(0);
      return;
    }

    if (finePointer) {
      let rect: DOMRect | null = null;
      const onEnter = () => {
        rect = el.getBoundingClientRect();
      };
      const onMove = (e: PointerEvent) => {
        rect ??= el.getBoundingClientRect();
        const nx = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1);
        const ny = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1);
        rawY.set(nx * MAX_TILT);
        rawX.set(-ny * MAX_TILT);
      };
      const onLeave = () => {
        rect = null;
        rest();
      };
      el.addEventListener("pointerenter", onEnter);
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerleave", onLeave);
      return () => {
        el.removeEventListener("pointerenter", onEnter);
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerleave", onLeave);
        rest();
      };
    }

    const float = () => {
      el.dataset.float = "";
    };
    // iOS exposes requestPermission and only fires events after a prompt: never ask, just float.
    const Orientation = typeof DeviceOrientationEvent === "undefined" ? undefined : DeviceOrientationEvent;
    const needsPermission =
      !!Orientation && typeof (Orientation as unknown as { requestPermission?: unknown }).requestPermission === "function";
    if (!Orientation || needsPermission) {
      float();
      return () => {
        delete el.dataset.float;
      };
    }
    if (!active) return;

    let base: { beta: number; gamma: number } | null = null;
    const waiting = setTimeout(float, ORIENTATION_WAIT_MS);
    const onOrientation = (e: DeviceOrientationEvent) => {
      if (e.beta == null || e.gamma == null) return;
      clearTimeout(waiting);
      delete el.dataset.float;
      base ??= { beta: e.beta, gamma: e.gamma };
      base.beta += (e.beta - base.beta) * BASELINE_DRIFT;
      base.gamma += (e.gamma - base.gamma) * BASELINE_DRIFT;
      rawY.set(clamp((e.gamma - base.gamma) / DEVICE_RANGE) * MAX_TILT);
      rawX.set(-clamp((e.beta - base.beta) / DEVICE_RANGE) * MAX_TILT);
    };
    window.addEventListener("deviceorientation", onOrientation);
    return () => {
      clearTimeout(waiting);
      window.removeEventListener("deviceorientation", onOrientation);
      delete el.dataset.float;
      rest();
    };
  }, [ref, reduce, finePointer, active, rawX, rawY, rotateX, rotateY]);

  return { rotateX, rotateY };
}
