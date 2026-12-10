// Chroma-key helpers for turning solid-blue-background JPEGs into transparent RGBA.

/** Key out a pure-blue background in place. rgba is a flat RGBA buffer. */
export function blueKey(rgba, lo = 40, hi = 110) {
  for (let i = 0; i < rgba.length; i += 4) {
    const r = rgba[i];
    const g = rgba[i + 1];
    const b = rgba[i + 2];
    const m = r > g ? r : g;
    const blueness = b - m;
    let a;
    if (blueness <= lo) a = 255;
    else if (blueness >= hi) a = 0;
    else a = Math.round(255 * (1 - (blueness - lo) / (hi - lo)));
    if (blueness > 0) rgba[i + 2] = m; // despill
    rgba[i + 3] = Math.min(rgba[i + 3], a);
  }
}

/** Zero out faint alpha (< min) in place. */
export function clearFringe(rgba, min = 16) {
  for (let i = 3; i < rgba.length; i += 4) {
    if (rgba[i] < min) rgba[i] = 0;
  }
}

/** Bounding box of pixels with alpha >= min, or null if none. */
export function alphaBBox(rgba, width, height, min = 16) {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (rgba[(y * width + x) * 4 + 3] >= min) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  return { left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}
