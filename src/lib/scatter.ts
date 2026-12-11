import { PIZZA_TOPPINGS, type PizzaTopping } from "@/lib/catalog";

export interface Placement {
  topping: PizzaTopping;
  key: string;
  /** -1..1 relative to the cheese radius */
  x: number;
  y: number;
  /** degrees */
  rotation: number;
  scale: number;
}

const SEED = 20261211;
const PIECES_PER_TOPPING = 8;
const MAX_RADIUS = 0.86;
const CANDIDATES = 96;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Point = { x: number; y: number };

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const minDist = (p: Point, others: Point[]) =>
  others.reduce((m, o) => Math.min(m, dist(p, o)), Infinity);

function randomInDisc(rand: () => number): Point {
  const r = MAX_RADIUS * Math.sqrt(rand());
  const a = rand() * Math.PI * 2;
  return { x: r * Math.cos(a), y: r * Math.sin(a) };
}

/** Mitchell's best-candidate: each point is the best of CANDIDATES random tries. */
function bestCandidatePoints(count: number, rand: () => number): Point[] {
  const points: Point[] = [];
  for (let i = 0; i < count; i++) {
    let best = randomInDisc(rand);
    let bestScore = minDist(best, points);
    for (let c = 1; c < CANDIDATES; c++) {
      const cand = randomInDisc(rand);
      const score = minDist(cand, points);
      if (score > bestScore) {
        best = cand;
        bestScore = score;
      }
    }
    points.push(best);
  }
  return points;
}

/** Round-robin greedy farthest-point assignment of the pool to each topping. */
function assign(pool: Point[]): Point[][] {
  const n = PIZZA_TOPPINGS.length;
  const free = [...pool];
  const groups: Point[][] = Array.from({ length: n }, () => []);
  for (let round = 0; round < PIECES_PER_TOPPING; round++) {
    for (let i = 0; i < n; i++) {
      const own = groups[i];
      let pickIdx = 0;
      if (own.length === 0) {
        const angle = (i * 36 * Math.PI) / 180;
        const target = { x: 0.5 * Math.cos(angle), y: 0.5 * Math.sin(angle) };
        let bestD = Infinity;
        free.forEach((p, idx) => {
          const d = dist(p, target);
          if (d < bestD) {
            bestD = d;
            pickIdx = idx;
          }
        });
      } else {
        let bestScore = -Infinity;
        free.forEach((p, idx) => {
          const s = minDist(p, own);
          if (s > bestScore) {
            bestScore = s;
            pickIdx = idx;
          }
        });
      }
      own.push(free.splice(pickIdx, 1)[0]);
    }
  }
  return groups;
}

interface Piece extends Point {
  rotation: number;
  scale: number;
}

function build(): Record<PizzaTopping, Piece[]> {
  const rand = mulberry32(SEED);
  const pool = bestCandidatePoints(PIZZA_TOPPINGS.length * PIECES_PER_TOPPING, rand);
  const groups = assign(pool);
  const out = {} as Record<PizzaTopping, Piece[]>;
  PIZZA_TOPPINGS.forEach((t, i) => {
    out[t.id] = groups[i].map((p) => ({
      x: p.x,
      y: p.y,
      rotation: rand() * 360,
      scale: 0.92 + rand() * 0.16,
    }));
  });
  return out;
}

const PIECES = build();

export const TOPPING_POINTS = Object.fromEntries(
  PIZZA_TOPPINGS.map((t) => [t.id, PIECES[t.id].map(({ x, y }) => ({ x, y }))]),
) as Record<PizzaTopping, { x: number; y: number }[]>;

/** Pieces for each topping, in order; duplicates and unknown ids are skipped. */
export function placeToppings(toppings: PizzaTopping[]): Placement[] {
  const unique = [...new Set(toppings)].filter((t) => Object.hasOwn(PIECES, t));
  return unique.flatMap((topping) =>
    PIECES[topping].map((p, i) => ({
      topping,
      key: `${topping}-${i}`,
      x: p.x,
      y: p.y,
      rotation: p.rotation,
      scale: p.scale,
    })),
  );
}
