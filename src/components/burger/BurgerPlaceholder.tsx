import { useId, type ReactNode } from "react";
import type { BurgerSauce } from "@/lib/catalog";
import { thicknessOf, type BurgerLayer } from "@/lib/burger-stack";

/**
 * Drawn stand-in for a burger layer photo, in one consistent side view.
 * The viewBox is 100 wide and exactly `thickness × 100` tall, so the drawing occupies the same box the photo
 * will; only soft overhangs (cheese drape, lettuce frills, sauce drips) spill outside it.
 */
export default function BurgerPlaceholder({ layer }: { layer: BurgerLayer }) {
  const uid = useId().replace(/[^\w-]/g, "");
  const h = Math.round(thicknessOf(layer) * 1e4) / 100;
  const id = (name: string) => `${uid}-${name}`;
  return (
    <svg
      aria-hidden
      viewBox={`0 0 100 ${h}`}
      className="block h-full w-full overflow-visible"
      focusable="false"
    >
      {draw(layer, id)}
    </svg>
  );
}

type Id = (name: string) => string;

function draw(layer: BurgerLayer, id: Id): ReactNode {
  switch (layer.image) {
    case "bun-bottom":
      return <BottomBun id={id} />;
    case "bun-brioche-top":
      return <TopBun id={id} sesame={false} />;
    case "bun-sesame-top":
      return <TopBun id={id} sesame />;
    case "patty-beef":
      return <BeefPatty id={id} />;
    case "patty-chicken":
      return <ChickenPatty id={id} />;
    case "patty-veggie":
      return <VeggiePatty id={id} />;
    case "cheese-cheddar-slice":
      return <Cheese id={id} swiss={false} />;
    case "cheese-swiss-slice":
      return <Cheese id={id} swiss />;
    case "bacon":
      return <Bacon id={id} />;
    case "lettuce":
      return <Lettuce id={id} />;
    case "tomato":
      return <Tomato id={id} />;
    case "onion":
      return <Onion />;
    case "pickles":
      return <Pickles id={id} />;
    case "jalapenos":
      return <Jalapenos />;
    case "sauce":
      return layer.sauce ? <SauceDrip sauce={layer.sauce} flip={layer.id === "sauce-bottom"} /> : null;
    default:
      return null;
  }
}

/* ---------- geometry helpers (module-level, deterministic: same strings on server and client) ---------- */

type Pt = [number, number];
const r2 = (v: number) => Math.round(v * 100) / 100;

/** Fixed pseudo-random sequence in [-1, 1]. */
function noise(seed: number, n: number): number[] {
  let s = seed;
  return Array.from({ length: n }, () => {
    s = (s * 16807) % 2147483647;
    return (s / 2147483647) * 2 - 1;
  });
}

/** Smooth closed path through points (quadratic curves via midpoints). */
function smoothClosed(pts: Pt[]): string {
  const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const start = mid(pts[pts.length - 1], pts[0]);
  let d = `M${r2(start[0])},${r2(start[1])}`;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const m = mid(p, pts[(i + 1) % pts.length]);
    d += ` Q${r2(p[0])},${r2(p[1])} ${r2(m[0])},${r2(m[1])}`;
  }
  return `${d} Z`;
}

/**
 * A stadium (pill) outline from x0 to x1 and y0 to y1, sampled into `n` points, each pushed in or out
 * along its normal by up to `amp`: 0 gives a clean slab, larger values a craggy fried edge.
 */
function stadium(x0: number, x1: number, y0: number, y1: number, n: number, amp: number, seed: number): string {
  const r = (y1 - y0) / 2;
  const cy = y0 + r;
  const left = x0 + r;
  const right = x1 - r;
  const flat = right - left;
  const arc = Math.PI * r;
  const total = 2 * flat + 2 * arc;
  const jitter = noise(seed, n);
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    let s = (i / n) * total;
    let x: number, y: number, nx: number, ny: number;
    if (s < flat) {
      [x, y, nx, ny] = [left + s, y0, 0, -1];
    } else if ((s -= flat) < arc) {
      const a = -Math.PI / 2 + s / r;
      [nx, ny] = [Math.cos(a), Math.sin(a)];
      [x, y] = [right + r * nx, cy + r * ny];
    } else if ((s -= arc) < flat) {
      [x, y, nx, ny] = [right - s, y1, 0, 1];
    } else {
      s -= flat;
      const a = Math.PI / 2 + s / r;
      [nx, ny] = [Math.cos(a), Math.sin(a)];
      [x, y] = [left + r * nx, cy + r * ny];
    }
    const k = amp * jitter[i];
    pts.push([x + nx * k, y + ny * k]);
  }
  return smoothClosed(pts);
}

/** Wavy strip: top edge f(x), bottom edge g(x), sampled from x0 to x1. */
function strip(x0: number, x1: number, step: number, top: (x: number) => number, bottom: (x: number) => number): string {
  const xs: number[] = [];
  for (let x = x0; x <= x1 + 1e-9; x += step) xs.push(x);
  const up = xs.map((x) => `${r2(x)},${r2(top(x))}`);
  const down = [...xs].reverse().map((x) => `${r2(x)},${r2(bottom(x))}`);
  return `M${up.join(" L")} L${down.join(" L")} Z`;
}

/** Points along a wave, as a polyline path (for fat streaks and veins). */
function wave(x0: number, x1: number, step: number, f: (x: number) => number): string {
  const pts: string[] = [];
  for (let x = x0; x <= x1 + 1e-9; x += step) pts.push(`${r2(x)},${r2(f(x))}`);
  return `M${pts.join(" L")}`;
}

/** Fixed scatter of dots inside a box, used for crumbs, flecks and pores. */
function dots(seed: number, n: number, x0: number, x1: number, y0: number, y1: number): Pt[] {
  const a = noise(seed, n);
  const b = noise(seed + 7919, n);
  return a.map((u, i) => [r2(x0 + ((u + 1) / 2) * (x1 - x0)), r2(y0 + ((b[i] + 1) / 2) * (y1 - y0))]);
}

const BEEF_SHAPE = stadium(1.2, 98.8, -0.5, 16.5, 56, 0.35, 11);
const BEEF_SPECKS = dots(23, 26, 7, 93, 4, 14);
const CHICKEN_SHAPE = stadium(0.8, 99.2, -0.3, 16.3, 96, 1.35, 5);
const CHICKEN_CRAGS = dots(53, 16, 6, 94, 3, 14);
const CHICKEN_CRUMBS = dots(41, 34, 5, 95, 2.4, 13.6);
const VEGGIE_SHAPE = stadium(1.6, 98.4, -0.5, 16.5, 48, 0.22, 29);
const VEGGIE_FLECKS = dots(61, 30, 7, 93, 3.2, 13);
const BOTTOM_PORES = dots(73, 18, 6, 94, 0.6, 3.4);

const SESAME: [number, number, number][] = [
  [31, 6, -20], [43, 4.3, 10], [56, 4.4, -5], [68, 6.2, 25],
  [21, 10.6, -35], [35, 9.6, 15], [48, 8.6, -15], [61, 9.2, 30], [75, 10.8, -10],
  [14, 16, -40], [27, 14.4, 20], [41, 13.6, -25], [54, 13.2, 5], [67, 14.2, -30], [82, 15.8, 35],
  [11, 22, 10], [23, 20, -15], [36, 18.8, 40], [50, 18.2, -10], [62, 19.2, 20], [75, 20.2, -35], [88, 22.2, 15],
];

/* ---------- buns ---------- */

function TopBun({ id, sesame }: { id: Id; sesame: boolean }) {
  const dome = "M2.5,30.6 C2.5,12.5 22,1.4 50,1.4 C78,1.4 97.5,12.5 97.5,30.6 Q97.5,34 94,34 L6,34 Q2.5,34 2.5,30.6 Z";
  const [hi, mid, lo] = sesame ? ["#F1BE6E", "#D9964A", "#A8642A"] : ["#EFA857", "#C9752C", "#8A4519"];
  return (
    <>
      <defs>
        <radialGradient id={id("crust")} cx="0.36" cy="0.22" r="0.85">
          <stop offset="0" stopColor={hi} />
          <stop offset="0.55" stopColor={mid} />
          <stop offset="1" stopColor={lo} />
        </radialGradient>
        <linearGradient id={id("under")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.62" stopColor="#5A2A10" stopOpacity="0" />
          <stop offset="1" stopColor="#5A2A10" stopOpacity="0.32" />
        </linearGradient>
        <radialGradient id={id("gloss")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFF6E2" stopOpacity={sesame ? 0.32 : 0.62} />
          <stop offset="1" stopColor="#FFF6E2" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d={dome} fill={`url(#${id("crust")})`} />
      <path d={dome} fill={`url(#${id("under")})`} />
      <ellipse cx="35" cy="8.4" rx="19" ry="4.2" transform="rotate(-9 35 8.4)" fill={`url(#${id("gloss")})`} />
      {!sesame && <ellipse cx="70" cy="7.6" rx="6" ry="1.6" transform="rotate(12 70 7.6)" fill={`url(#${id("gloss")})`} />}
      {sesame &&
        SESAME.map(([x, y, rot]) => (
          <ellipse
            key={`${x}-${y}`}
            cx={x}
            cy={y}
            rx="1.45"
            ry="0.72"
            transform={`rotate(${rot} ${x} ${y})`}
            fill="#FCEFCF"
            stroke="#D2A866"
            strokeWidth="0.2"
          />
        ))}
      {/* Soft crumb lip where the bun was cut. */}
      <path d="M4,31.2 L96,31.2 Q96.8,34.5 94,34.5 L6,34.5 Q3.2,34.5 4,31.2 Z" fill="#F0CF92" />
    </>
  );
}

function BottomBun({ id }: { id: Id }) {
  return (
    <>
      <defs>
        <linearGradient id={id("crust")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E2A250" />
          <stop offset="0.7" stopColor="#C47A34" />
          <stop offset="1" stopColor="#97561F" />
        </linearGradient>
        <linearGradient id={id("toast")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#D99A4C" />
          <stop offset="1" stopColor="#F0CD8B" />
        </linearGradient>
        <linearGradient id={id("side")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5A2A10" stopOpacity="0.28" />
          <stop offset="0.18" stopColor="#5A2A10" stopOpacity="0" />
          <stop offset="0.82" stopColor="#5A2A10" stopOpacity="0" />
          <stop offset="1" stopColor="#5A2A10" stopOpacity="0.28" />
        </linearGradient>
      </defs>
      <path
        d="M1.8,4 L98.2,4 C98.8,12.4 94,19.6 84,19.8 L16,19.8 C6,19.6 1.2,12.4 1.8,4 Z"
        fill={`url(#${id("crust")})`}
      />
      <path d="M1.8,4 L98.2,4 C98.8,12.4 94,19.6 84,19.8 L16,19.8 C6,19.6 1.2,12.4 1.8,4 Z" fill={`url(#${id("side")})`} />
      {/* Toasted cut face. */}
      <path d="M1.4,0.8 Q1.4,-0.5 3,-0.5 L97,-0.5 Q98.6,-0.5 98.6,0.8 L98.6,4.6 L1.4,4.6 Z" fill={`url(#${id("toast")})`} />
      {BOTTOM_PORES.map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="0.9" ry="0.32" fill="#B9732F" opacity="0.38" />
      ))}
      <path d="M8,17.2 Q50,19.4 92,17.2" stroke="#7A4016" strokeOpacity="0.22" strokeWidth="0.8" fill="none" />
    </>
  );
}

/* ---------- patties ---------- */

function BeefPatty({ id }: { id: Id }) {
  return (
    <>
      <defs>
        <linearGradient id={id("meat")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7A4127" />
          <stop offset="0.35" stopColor="#552915" />
          <stop offset="1" stopColor="#2E140A" />
        </linearGradient>
        <clipPath id={id("clip")}>
          <path d={BEEF_SHAPE} />
        </clipPath>
      </defs>
      <path d={BEEF_SHAPE} fill={`url(#${id("meat")})`} />
      <g clipPath={`url(#${id("clip")})`}>
        {/* Seared crust along the top and grill bars across the side. */}
        <path d="M0,0 H100 V3.6 Q50,5 0,3.6 Z" fill="#9A5530" opacity="0.55" />
        {[14, 29, 44, 59, 74, 89].map((x) => (
          <path key={x} d={`M${x},1.5 L${x - 5},16`} stroke="#1E0C05" strokeWidth="1.9" strokeLinecap="round" opacity="0.32" />
        ))}
        {BEEF_SPECKS.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 0.55 : 0.35} fill={i % 2 ? "#A2623A" : "#1E0C05"} opacity="0.7" />
        ))}
      </g>
      <ellipse cx="30" cy="3.2" rx="8" ry="0.7" fill="#FFE2C4" opacity="0.32" />
      <ellipse cx="66" cy="3" rx="4" ry="0.5" fill="#FFE2C4" opacity="0.26" />
    </>
  );
}

function ChickenPatty({ id }: { id: Id }) {
  return (
    <>
      <defs>
        <linearGradient id={id("fry")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F0B455" />
          <stop offset="0.45" stopColor="#D2852C" />
          <stop offset="1" stopColor="#94501A" />
        </linearGradient>
      </defs>
      <path d={CHICKEN_SHAPE} fill={`url(#${id("fry")})`} />
      {CHICKEN_CRAGS.map(([x, y], i) => (
        <path
          key={`c${i}`}
          d={`M${x - 1.6},${y} q0.8,-0.9 1.6,0 q0.8,0.9 1.6,0`}
          stroke="#8E4A16"
          strokeWidth="0.45"
          strokeLinecap="round"
          fill="none"
          opacity="0.55"
        />
      ))}
      {CHICKEN_CRUMBS.map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={i % 4 === 0 ? 0.75 : 0.45}
          fill={i % 3 === 0 ? "#FAD99A" : "#AE6522"}
          opacity={i % 3 === 0 ? 0.85 : 0.55}
        />
      ))}
      <path d="M12,3 Q50,1.6 88,3" stroke="#FFE9B8" strokeWidth="0.9" strokeLinecap="round" fill="none" opacity="0.6" />
    </>
  );
}

function VeggiePatty({ id }: { id: Id }) {
  const fleck = ["#7FAA46", "#E3883A", "#F2CB55", "#5D8A35"];
  return (
    <>
      <defs>
        <linearGradient id={id("veg")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8E7440" />
          <stop offset="0.45" stopColor="#6C5428" />
          <stop offset="1" stopColor="#47351A" />
        </linearGradient>
      </defs>
      <path d={VEGGIE_SHAPE} fill={`url(#${id("veg")})`} />
      <path d="M6,3.2 Q50,1.4 94,3.2" stroke="#3E2C12" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.35" />
      {VEGGIE_FLECKS.map(([x, y], i) => (
        <rect
          key={i}
          x={x}
          y={y}
          width={i % 3 === 0 ? 1.6 : 1}
          height="0.8"
          rx="0.4"
          transform={`rotate(${(i * 47) % 180} ${x} ${y})`}
          fill={fleck[i % fleck.length]}
          opacity="0.9"
        />
      ))}
      <ellipse cx="32" cy="3.4" rx="7" ry="0.6" fill="#FFF0CF" opacity="0.25" />
    </>
  );
}

/* ---------- cheese, bacon ---------- */

function Cheese({ id, swiss }: { id: Id; swiss: boolean }) {
  const [top, bottom] = swiss ? ["#F8EDBE", "#E3CC7C"] : ["#FBB532", "#E38A0E"];
  const drape =
    "M-1.5,0 L101.5,0 L104,8 Q104.6,9.8 102.8,9.1 L95,3 L79,3 C76.6,3 76.4,4 76.4,6.2 C76.4,8.8 72.4,8.8 72.4,6.2 " +
    "C72.4,4 72,3 69.6,3 L41,3 C38.8,3 38.6,4.2 38.6,7.6 C38.6,10.8 34,10.8 34,7.6 C34,4.2 33.6,3 31.6,3 " +
    "L5,3 L-2.8,9.1 Q-4.6,9.8 -4,8 Z";
  return (
    <>
      <defs>
        <linearGradient id={id("melt")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>
      <path d={drape} fill={`url(#${id("melt")})`} />
      <path d="M2,0.7 L98,0.7" stroke="#FFF3CC" strokeWidth="0.6" strokeLinecap="round" opacity="0.7" />
      <ellipse cx="36.2" cy="8.4" rx="0.8" ry="0.6" fill="#FFF3CC" opacity="0.6" />
      {swiss && (
        <>
          <ellipse cx="99.6" cy="4.6" rx="0.9" ry="0.7" fill="#CDB466" />
          <ellipse cx="0.6" cy="5.4" rx="0.8" ry="0.65" fill="#CDB466" />
          <ellipse cx="56" cy="1.6" rx="1.1" ry="0.6" fill="#D8C273" />
          <ellipse cx="20" cy="1.7" rx="0.8" ry="0.5" fill="#D8C273" />
        </>
      )}
    </>
  );
}

const TAU = Math.PI * 2;
const BACON_BACK = strip(-3, 103, 2, (x) => 1.4 + 0.8 * Math.sin((x / 24) * TAU + 1.6), (x) => 4.8 + 0.6 * Math.sin((x / 24) * TAU + 1.2));
const BACON_FRONT = strip(-1, 101, 2, (x) => 0.4 + 0.9 * Math.sin((x / 26) * TAU), (x) => 4.1 + 0.8 * Math.sin((x / 26) * TAU + 0.4));
const BACON_FAT_1 = wave(1, 99, 2, (x) => 1.7 + 0.9 * Math.sin((x / 26) * TAU + 0.1));
const BACON_FAT_2 = wave(1, 99, 2, (x) => 3 + 0.85 * Math.sin((x / 26) * TAU + 0.3));

function Bacon({ id }: { id: Id }) {
  return (
    <>
      <defs>
        <linearGradient id={id("meat")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#C04A30" />
          <stop offset="1" stopColor="#7E2716" />
        </linearGradient>
      </defs>
      <path d={BACON_BACK} fill="#6E2214" />
      <path d={BACON_FRONT} fill={`url(#${id("meat")})`} />
      <path d={BACON_FAT_1} stroke="#F6D2B0" strokeWidth="0.75" fill="none" strokeLinecap="round" opacity="0.9" />
      <path d={BACON_FAT_2} stroke="#E9A988" strokeWidth="0.45" fill="none" strokeLinecap="round" opacity="0.75" />
    </>
  );
}

/* ---------- veg ---------- */

/** 0 at the leaf's tips, 1 across the middle, so the leaf tapers instead of ending in a hard cut. */
const leafEnvelope = (x: number) => Math.min(1, (x + 6) / 9, (106 - x) / 9);
const LETTUCE_SHAPE = strip(
  -6,
  106,
  2,
  (x) => 3 - leafEnvelope(x) * (2.4 + 1.4 * Math.abs(Math.sin(x * 0.33)) + 0.4 * Math.sin(x * 0.9 + 1)),
  (x) => 3 + leafEnvelope(x) * (2.6 + 1.6 * Math.abs(Math.sin(x * 0.21 + 0.6)) + 0.4 * Math.sin(x * 1.1)),
);
const LETTUCE_FOLD = strip(
  -2,
  102,
  2,
  (x) => 3 + leafEnvelope(x) * (0.1 + 0.6 * Math.sin(x * 0.5)),
  (x) => 3 + leafEnvelope(x) * (1.8 + 1.2 * Math.abs(Math.sin(x * 0.21 + 0.6))),
);

function Lettuce({ id }: { id: Id }) {
  return (
    <>
      <defs>
        <linearGradient id={id("leaf")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#A9D468" />
          <stop offset="0.55" stopColor="#6BA83A" />
          <stop offset="1" stopColor="#3F7A26" />
        </linearGradient>
      </defs>
      <path d={LETTUCE_SHAPE} fill={`url(#${id("leaf")})`} />
      <path d={LETTUCE_FOLD} fill="#4F8C2C" opacity="0.45" />
      {[10, 31, 52, 73, 92].map((x, i) => (
        <path
          key={x}
          d={`M${x - 6},${2.2 + (i % 2) * 0.6} Q${x},${0.6 + (i % 2) * 0.5} ${x + 7},${2.4}`}
          stroke="#DDF0B4"
          strokeWidth="0.45"
          fill="none"
          strokeLinecap="round"
          opacity="0.75"
        />
      ))}
    </>
  );
}

function Tomato({ id }: { id: Id }) {
  const slice = (x: number, w: number, key: string) => (
    <g key={key}>
      <rect x={x} y="-0.2" width={w} height="6.4" rx="2" fill={`url(#${id("skin")})`} />
      <rect x={x + 1.4} y="1.5" width={w - 2.8} height="3.2" rx="1.4" fill="#E86A4E" />
      {/* Seed pockets in the gel. */}
      {[0.17, 0.39, 0.61, 0.83].map((f) => (
        <g key={f}>
          <ellipse cx={r2(x + w * f)} cy="3.1" rx="3.6" ry="1.05" fill="#F6A585" />
          <ellipse cx={r2(x + w * f - 1)} cy="3.1" rx="0.55" ry="0.32" fill="#F9DE97" />
          <ellipse cx={r2(x + w * f + 1)} cy="3.15" rx="0.55" ry="0.32" fill="#F9DE97" />
        </g>
      ))}
      <path d={`M${x + 2.5},0.6 L${x + w - 2.5},0.6`} stroke="#FFD2C2" strokeWidth="0.45" strokeLinecap="round" opacity="0.75" />
    </g>
  );
  return (
    <>
      <defs>
        <linearGradient id={id("skin")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E24A33" />
          <stop offset="1" stopColor="#A8261A" />
        </linearGradient>
      </defs>
      {slice(0, 53, "a")}
      {slice(47, 53, "b")}
    </>
  );
}

/** Thin side-on rings: a coloured outer band with a pale inner band (onion, jalapeño). */
function Rings({ pieces, outer, inner, seeds }: { pieces: [number, number, number][]; outer: string; inner: string; seeds?: string }) {
  return (
    <>
      {pieces.map(([x, w, y]) => (
        <g key={x}>
          <rect x={x} y={y} width={w} height="2.3" rx="1.15" fill={outer} />
          <rect x={x + 0.9} y={y + 0.6} width={w - 1.8} height="1.1" rx="0.55" fill={inner} />
          {seeds &&
            [0.3, 0.5, 0.7].map((f) => (
              <circle key={f} cx={r2(x + w * f)} cy={r2(y + 1.15)} r="0.32" fill={seeds} />
            ))}
        </g>
      ))}
    </>
  );
}

function Onion() {
  return (
    <Rings
      pieces={[[3, 34, 0.5], [31, 36, 0.2], [62, 35, 0.6]]}
      outer="#8C3B76"
      inner="#D9A6C8"
    />
  );
}

function Jalapenos() {
  return (
    <Rings
      pieces={[[4, 22, 0.5], [24, 21, 0.2], [43, 22, 0.6], [63, 21, 0.3], [80, 17, 0.5]]}
      outer="#3D8A2C"
      inner="#D3E6A2"
      seeds="#FBF5DA"
    />
  );
}

function Pickles({ id }: { id: Id }) {
  return (
    <>
      <defs>
        <linearGradient id={id("pickle")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8FA83E" />
          <stop offset="1" stopColor="#566F1E" />
        </linearGradient>
      </defs>
      {[[4, 0.5], [28, 0.2], [51, 0.6], [74, 0.3]].map(([x, y]) => (
        <g key={x}>
          <rect x={x} y={y} width="23" height="2.4" rx="1.2" fill={`url(#${id("pickle")})`} />
          <path
            d={`M${x + 1.5},${y + 0.5} L${x + 21.5},${y + 0.5}`}
            stroke="#C9D98A"
            strokeWidth="0.35"
            strokeDasharray="0.9 0.7"
            opacity="0.9"
          />
        </g>
      ))}
    </>
  );
}

/* ---------- sauce ---------- */

const SAUCE_COLOURS: Record<BurgerSauce, string> = {
  ketchup: "#B3261E",
  mayo: "#F4EBD0",
  bbq: "#5A2A14",
  house: "#E89A3C",
};

/** [x, length] of each drip hanging from the sauce band. */
const DRIPS: [number, number][] = [[13, 4.2], [30, 2.4], [51, 5.6], [69, 3], [86, 4.6]];
const DRIP_PATH = (() => {
  let d = "M2,0.3 Q50,-0.5 98,0.3 Q100.4,1 98,2";
  for (const [x, len] of [...DRIPS].reverse()) {
    const end = 2 + len - 1.3;
    d += ` L${x + 1.9},2 Q${x + 1.3},2.5 ${x + 1.3},3.3 L${x + 1.3},${r2(end)} A1.3,1.3 0 0 1 ${x - 1.3},${r2(end)} L${x - 1.3},3.3 Q${x - 1.3},2.5 ${x - 1.9},2`;
  }
  return `${d} L2,2 Q-0.4,1 2,0.3 Z`;
})();

function SauceDrip({ sauce, flip }: { sauce: BurgerSauce; flip: boolean }) {
  const light = sauce === "mayo";
  return (
    <g transform={flip ? "matrix(-1 0 0 1 100 0)" : undefined}>
      <path
        d={DRIP_PATH}
        fill={SAUCE_COLOURS[sauce]}
        stroke={light ? "#D8C79C" : "none"}
        strokeWidth={light ? 0.25 : 0}
      />
      <path d="M8,0.7 Q40,0.2 70,0.7" stroke="#FFFFFF" strokeWidth="0.45" strokeLinecap="round" fill="none" opacity={light ? 0.7 : 0.35} />
      {DRIPS.filter((_, i) => i % 2 === 0).map(([x, len]) => (
        <ellipse key={x} cx={x - 0.4} cy={r2(1.6 + len - 1.4)} rx="0.35" ry="0.55" fill="#FFFFFF" opacity={light ? 0.6 : 0.3} />
      ))}
    </g>
  );
}
