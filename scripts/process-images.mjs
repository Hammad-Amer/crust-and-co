// Turns raw AI food photos in assets-raw/ into small transparent WebP layers.
// Run with: npm run images
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { blueKey, clearFringe, alphaBBox } from "./lib/keying.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RAW = path.join(root, "assets-raw");
const OUT = path.join(root, "public", "food");
const MANIFEST = path.join(root, "src", "generated", "food-manifest.json");

const SIZES = [480, 960];
const ALIASES = { "burger-patty": "patty-beef" };
const NO_PAD = [
  "bun-", "patty-", "cheese-cheddar-slice", "cheese-swiss-slice", "lettuce", "tomato",
  "onion", "pickles", "bacon", "jalapenos", "hero-burger", "hero-wings", "burger-",
];
const TOPPING_WARN_BYTES = 15 * 1024;

fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(path.dirname(MANIFEST), { recursive: true });

const files = fs
  .readdirSync(RAW)
  .filter((f) => /\.(png|jpe?g)$/i.test(f) && !f.includes("-keyed"))
  .sort();

const manifest = {};
const rows = [];

for (const file of files) {
  const ext = path.extname(file);
  const raw = path.basename(file, ext);
  const name = ALIASES[raw] ?? raw;
  const isJpeg = /\.jpe?g$/i.test(ext);

  const { data, info } = await sharp(path.join(RAW, file))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const rgba = new Uint8Array(data.buffer, data.byteOffset, data.length);

  if (isJpeg) blueKey(rgba);
  clearFringe(rgba);

  const box = alphaBBox(rgba, info.width, info.height);
  if (!box) {
    console.warn(`skip ${file}: fully transparent`);
    continue;
  }

  let img = sharp(Buffer.from(rgba.buffer, rgba.byteOffset, rgba.length), {
    raw: { width: info.width, height: info.height, channels: 4 },
  }).extract(box);

  let w = box.width;
  let h = box.height;
  if (!NO_PAD.some((p) => raw.startsWith(p))) {
    const side = Math.max(w, h);
    const top = Math.floor((side - h) / 2);
    const left = Math.floor((side - w) / 2);
    img = img.extend({
      top,
      bottom: side - h - top,
      left,
      right: side - w - left,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    });
    w = side;
    h = side;
  }

  // Materialize once so each resize starts from the same pixels.
  const prepared = await img.png().toBuffer();
  manifest[name] = { w, h };

  const bytes = {};
  for (const size of SIZES) {
    const outFile = path.join(OUT, `${name}-${size}.webp`);
    await sharp(prepared)
      .resize({ width: size, withoutEnlargement: false })
      .webp({ quality: 80, alphaQuality: 90, effort: 5 })
      .toFile(outFile);
    bytes[size] = fs.statSync(outFile).size;
  }
  rows.push({ name, w, h, b480: bytes[480], b960: bytes[960] });
  if (name.startsWith("top-") && bytes[480] > TOPPING_WARN_BYTES) {
    console.warn(`WARN: ${name}-480.webp is ${(bytes[480] / 1024).toFixed(1)} KB (> 15 KB)`);
  }
}

const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
fs.writeFileSync(MANIFEST, JSON.stringify(sorted, null, 2) + "\n");

console.log("name".padEnd(24), "trimmed".padEnd(11), "480 KB".padStart(8), "960 KB".padStart(8));
for (const r of rows) {
  console.log(
    r.name.padEnd(24),
    `${r.w}x${r.h}`.padEnd(11),
    (r.b480 / 1024).toFixed(1).padStart(8),
    (r.b960 / 1024).toFixed(1).padStart(8),
  );
}
console.log(`\n${rows.length} images, ${rows.length * SIZES.length} files -> public/food, manifest -> src/generated`);
