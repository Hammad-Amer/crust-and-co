/**
 * Fetches Motion's animation features once (a separate chunk). Imports nothing from Motion itself, so a page
 * can call it ahead of time, e.g. when the pointer heads for a button that opens a sheet, without adding
 * any animation code to its own first-load bundle.
 */
let features: Promise<typeof import("./features").default> | undefined;

export function loadMotionFeatures() {
  features ??= import("./features").then((mod) => mod.default);
  return features;
}
