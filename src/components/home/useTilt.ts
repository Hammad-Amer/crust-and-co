"use client";

import { useEffect, type RefObject } from "react";
import { useMediaQuery } from "@/components/useMediaQuery";

/** Largest tilt on either axis, in degrees. */
const MAX_TILT = 8;
/** Degrees of device tilt (away from the resting angle) that reach MAX_TILT. */
const DEVICE_RANGE = 20;
/** How quickly the resting device angle follows the hand, per event: holding still settles back to flat. */
const BASELINE_DRIFT = 0.02;
/** No orientation reading within this time means the sensor isn't there: fall back to the idle float. */
const ORIENTATION_WAIT_MS = 1200;
/** Spring that smooths the tilt toward its target. */
const SPRING = { stiffness: 140, damping: 18, mass: 0.6 };
/** Close enough to the target (degrees, degrees/s) to stop the frame loop. */
const REST = 0.01;

const clamp = (v: number) => Math.max(-1, Math.min(1, v));
const round = (v: number) => Math.round(v * 100) / 100;

/**
 * A spring-smoothed rotateX / rotateY written straight to `target.style.transform` (no React renders, no
 * animation library). The frame loop runs only while the tilt is moving.
 */
function createTilt(target: HTMLElement) {
  const pos = { x: 0, y: 0 };
  const vel = { x: 0, y: 0 };
  const goal = { x: 0, y: 0 };
  let frame = 0;
  let last = 0;

  const write = () => {
    target.style.transform =
      pos.x === 0 && pos.y === 0 ? "" : `rotateX(${round(pos.x)}deg) rotateY(${round(pos.y)}deg)`;
  };

  const step = (now: number) => {
    const dt = Math.min(0.064, (now - (last || now)) / 1000) || 1 / 60;
    last = now;
    let moving = false;
    for (const axis of ["x", "y"] as const) {
      const force = -SPRING.stiffness * (pos[axis] - goal[axis]) - SPRING.damping * vel[axis];
      vel[axis] += (force / SPRING.mass) * dt;
      pos[axis] += vel[axis] * dt;
      if (Math.abs(pos[axis] - goal[axis]) > REST || Math.abs(vel[axis]) > REST) moving = true;
      else {
        pos[axis] = goal[axis];
        vel[axis] = 0;
      }
    }
    write();
    frame = moving ? requestAnimationFrame(step) : 0;
    if (!moving) last = 0;
  };

  return {
    set(x: number, y: number) {
      goal.x = x;
      goal.y = y;
      if (!frame) frame = requestAnimationFrame(step);
    },
    /** Straight back to flat, no spring. */
    reset() {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      pos.x = pos.y = vel.x = vel.y = goal.x = goal.y = 0;
      write();
    },
  };
}

/**
 * Gentle "3D" tilt (±8°) of `target`, driven from `ref`.
 * - Fine pointers: follows the pointer across `ref`.
 * - Otherwise `deviceorientation`, where it works without a permission prompt (Android).
 * - Elsewhere (iOS, no sensor): sets `data-float` on `ref`; CSS runs a slow idle float under it.
 * - Reduced motion: stays flat and never floats.
 * `active` limits the sensor to the slide on screen.
 */
export function useTilt(
  ref: RefObject<HTMLElement | null>,
  target: RefObject<HTMLElement | null>,
  active = true,
): void {
  const reduce = useMediaQuery("(prefers-reduced-motion: reduce)");
  const finePointer = useMediaQuery("(hover: hover) and (pointer: fine)");

  useEffect(() => {
    const el = ref.current;
    const art = target.current;
    if (!el || !art) return;
    const tilt = createTilt(art);
    if (reduce) {
      tilt.reset();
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
        tilt.set(-ny * MAX_TILT, nx * MAX_TILT);
      };
      const onLeave = () => {
        rect = null;
        tilt.set(0, 0);
      };
      el.addEventListener("pointerenter", onEnter);
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerleave", onLeave);
      return () => {
        el.removeEventListener("pointerenter", onEnter);
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerleave", onLeave);
        tilt.reset();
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
    if (!active) return () => tilt.reset();

    let base: { beta: number; gamma: number } | null = null;
    const waiting = setTimeout(float, ORIENTATION_WAIT_MS);
    const onOrientation = (e: DeviceOrientationEvent) => {
      if (e.beta == null || e.gamma == null) return;
      clearTimeout(waiting);
      delete el.dataset.float;
      base ??= { beta: e.beta, gamma: e.gamma };
      base.beta += (e.beta - base.beta) * BASELINE_DRIFT;
      base.gamma += (e.gamma - base.gamma) * BASELINE_DRIFT;
      tilt.set(
        -clamp((e.beta - base.beta) / DEVICE_RANGE) * MAX_TILT,
        clamp((e.gamma - base.gamma) / DEVICE_RANGE) * MAX_TILT,
      );
    };
    window.addEventListener("deviceorientation", onOrientation);
    return () => {
      clearTimeout(waiting);
      window.removeEventListener("deviceorientation", onOrientation);
      delete el.dataset.float;
      tilt.reset();
    };
  }, [ref, target, reduce, finePointer, active]);
}
