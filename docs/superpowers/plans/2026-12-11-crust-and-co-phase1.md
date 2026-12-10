# Crust & Co. Phase 1 (Demo) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A hosted, mobile-first food-ordering demo: a hero slider, live-preview pizza and burger builders, a cart with edit, and checkout that stores a test order in Postgres.

**Architecture:** One Next.js App Router app. All prices and options come from one typed catalog (`src/lib/catalog.ts`), which client and server both import. The previews are stacked WebP layers animated with Motion (transform/opacity only). Orders go through a route handler that re-prices every line on the server, into Postgres via Drizzle. That's Neon in production and PGlite locally and in tests.

**Tech Stack:** Next.js 16.5.1, React 19, TypeScript, Tailwind CSS 4, motion 15, zustand 5, zod 4, drizzle-orm 0.45 + drizzle-kit 0.31, @neondatabase/serverless 1.2, @electric-sql/pglite 0.6, sharp 0.35, vitest 5.

**Spec:** `docs/superpowers/specs/2026-12-11-crust-and-co-design.md`

## Global Constraints

- Work only inside `WEBSITE/`. It is its own git repo: remote `https://github.com/Hammad-Amer/crust-and-co.git`, branch `main`.
- **No `Co-Authored-By` or any Claude attribution in commits.**
- **Tests are local only:** `tests/` and `vitest.config.ts` are gitignored and never pushed. Run them with `npm test`.
- `assets-raw/`, `.superpowers/`, `.data/` and `.env*` are gitignored. Processed images in `public/food/` are committed.
- Next.js 16 APIs: read the relevant page in `node_modules/next/dist/docs/` before writing routing, route-handler or font code. Don't rely on memory (for example, `params` is a Promise).
- Brand tokens (Tailwind `@theme`): `cream #FBF3E6`, `surface #F3E4CC`, `tomato #C8361F`, `basil #2E6B3F`, `espresso #2A1A12`. Fonts via `next/font/google`: Fraunces (display, italic headlines) and DM Sans (body).
- Money is always integer cents (`Cents = number`). Format with `formatPrice(cents) → "$12.90"`.
- Animate **only transform and opacity**. With `prefers-reduced-motion: reduce`, every animation becomes an instant change, and everything still works.
- Tap targets ≥ 44 px. Every option is a real `<button>` with `aria-pressed`, or a radio. The live total sits in an `aria-live="polite"` region.
- Mobile-first. Verify every UI task at a 390×844 viewport.
- Performance budget: first-load JS ≤ ~200 KB gzip on `/` and `/pizza`; mobile Lighthouse Performance ≥ 90.

## Review Focus

1. **Stale or tampered cart in localStorage** (a config from an older catalog, or an unknown topping) must not crash anything; invalid items are dropped when the cart loads. → Task 5 test `drops invalid persisted items`.
2. **Garbage URL params** (`/pizza?size=XL&top=foo,pepperoni,pepperoni`) → unknown values fall back to defaults, duplicates are removed, and nothing throws. → Task 5 test `parses garbage params safely`.
3. **Double-tapping Place order** creates exactly one order. → Task 10 test `same clientOrderId returns same order`, plus Task 11 disables the button while pending.
4. **Editing a deal item so it no longer qualifies** removes the discount, and the server agrees with the client. → Task 3 test `deal discount dropped when core broken`, plus Task 10 test `server ignores invalid deal`.
5. **A third burger sauce** is rejected by the schema, and the UI disables the unselected sauces at 2 with the hint "Pick up to 2". → Task 3 test `burger with 3 sauces invalid`, plus a Task 7 verification step.

---

## File Structure

```
WEBSITE/
  scripts/process-images.mjs        raw → public/food/*.webp + src/generated/food-manifest.json
  scripts/lib/keying.mjs            pure pixel functions (blue key, fringe, bbox)
  src/app/layout.tsx, globals.css   fonts, brand tokens, CartDrawer mount
  src/app/page.tsx                  home (hero + promos + how-it-works)
  src/app/pizza/page.tsx            pizza builder
  src/app/burger/page.tsx           burger builder
  src/app/cart/page.tsx             cart page
  src/app/checkout/page.tsx         checkout form
  src/app/order/[number]/page.tsx   confirmation (server component)
  src/app/api/orders/route.ts       POST orders
  src/lib/catalog.ts                types, options, prices, defaults, deals
  src/lib/pricing.ts                priceOf, linePrice, describe, orderTotals, formatPrice
  src/lib/schemas.ts                zod: configs, order request
  src/lib/scatter.ts                seeded topping placement
  src/lib/burger-stack.ts           layersFor + computeStack
  src/lib/url-config.ts             config <-> URLSearchParams
  src/lib/food.ts                   foodSrc/foodSrcSet + manifest access
  src/store/cart.ts                 zustand cart (persist + validate)
  src/components/FoodImage.tsx
  src/components/builder/*          OptionGroup, Chip, StickyBar, DealBadge, BuilderShell
  src/components/pizza/PizzaPreview.tsx
  src/components/burger/BurgerPreview.tsx, BurgerPlaceholder.tsx
  src/components/home/HeroSlider.tsx, useTilt.ts, PromoBanner.tsx
  src/components/cart/CartDrawer.tsx, CartLine.tsx
  src/db/schema.ts, src/db/index.ts, src/db/orders.ts, drizzle/ (migrations)
  tests/**                          (gitignored)
```

Model hint for subagent execution: **[main]** = most capable model, **[sonnet]** = mid-tier is fine.

---

### Task 1: Scaffold, repo, brand shell, test runner [sonnet]

**Files:** create the Next app files, `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx` (placeholder), `vitest.config.ts`, `tests/smoke.test.ts`; modify `.gitignore`.

**Interfaces:** Produces the `@/*` → `src/*` alias (in both tsconfig and the vitest config), the Tailwind color tokens `cream surface tomato basil espresso`, and the font CSS variables `--font-display` and `--font-body`.

- [ ] **Step 1:** Scaffold into a temp folder, then move it up (the folder already has files):
  `npx create-next-app@16.5.1 .scaffold --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --yes`, move everything from `.scaffold/` into `WEBSITE/` (merge `.gitignore`), then delete `.scaffold/`.
- [ ] **Step 2:** `npm i motion@15 zustand@5 zod@4` and `npm i -D vitest@5 @vitejs/plugin-react`. Add `"test": "vitest run"` to `package.json`.
- [ ] **Step 3:** `.gitignore` adds `assets-raw/ .superpowers/ .data/ .env* tests/ vitest.config.ts`.
- [ ] **Step 4:** Brand: put the tokens in `globals.css` `@theme`, with body bg `cream`, text `espresso` and font `--font-body`. In `layout.tsx`, set up Fraunces (with italic) and DM Sans via `next/font/google`, and `<html lang="en">`. Metadata title: "Crust & Co. — Build it your way".
- [ ] **Step 5:** `tests/smoke.test.ts` asserts `1 + 1 === 2`. Run `npm test`. Expected: 1 passed.
- [ ] **Step 6:** `npm run dev`. At `/`, a cream page with the Fraunces italic heading "Crust & Co." loads with no console errors.
- [ ] **Step 7:** `git init -b main`, `git remote add origin https://github.com/Hammad-Amer/crust-and-co.git`, then commit `chore: scaffold Next.js app with brand tokens`. Make sure `git status` shows no `assets-raw/` and no `tests/`.

### Task 2: Image pipeline [sonnet]

**Files:** create `scripts/lib/keying.mjs`, `scripts/process-images.mjs`, `tests/keying.test.ts`, `src/lib/food.ts`; generated `public/food/*.webp` and `src/generated/food-manifest.json`.

**Interfaces:**
- Produces `keying.mjs`: `blueKey(rgba: Uint8Array, lo=40, hi=110): void` (in place), `clearFringe(rgba, min=16): void`, `alphaBBox(rgba, width, height, min=16): {left, top, width, height} | null`.
- Produces the manifest `Record<string, { w: number; h: number }>` (trimmed pixel size before resize; the key is the raw basename, e.g. `"crust-classic"`).
- Produces `food.ts`: `hasFood(name: string): boolean`, `foodRatio(name: string): number` (h/w, 1 if missing), `foodSrc(name: string, size: 480 | 960): string` → `/food/${name}-${size}.webp`, `foodSrcSet(name: string): string`.
- Produces `FoodImage` (in Task 6 or later, wherever first needed): `<img>` with srcset, `sizes` prop, `alt`, `loading`, `draggable={false}`.

- [ ] **Step 1: Failing tests** in `tests/keying.test.ts`:
  - `blueKey` on pixel (0,0,254) gives alpha 0. On (200,60,30) alpha stays 255 and RGB is unchanged. On (60,60,120) (blueness 60) alpha ≈ 182 ±2 and B becomes 60.
  - `clearFringe` sets alpha 10 → 0 and leaves 200 at 200.
  - `alphaBBox` on a 4×4 buffer with only pixel (1,2) opaque returns `{left:1, top:2, width:1, height:1}`; an all-transparent buffer returns `null`.
- [ ] **Step 2:** `npm test` → FAIL (module missing).
- [ ] **Step 3:** Implement `keying.mjs`. Alpha = 255 when blueness (`B − max(R,G)`) ≤ lo, 0 when ≥ hi, linear in between. Despill clamps B to max(R,G) when B > max(R,G).
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Implement `process-images.mjs` (run as `npm run images`). For each file in `assets-raw/` (png/jpg/jpeg, skipping `*-keyed*`):
  1. Read raw RGBA with sharp.
  2. `blueKey` if jpg/jpeg.
  3. `clearFringe`.
  4. Crop to `alphaBBox`.
  5. Pad to square (transparent, centered) **unless** the name starts with `bun-`, `patty-`, `cheese-cheddar-slice`, `cheese-swiss-slice`, `lettuce`, `tomato`, `onion`, `pickles`, `bacon`, `jalapenos`, `hero-burger`, `hero-wings` or `burger-`.
  Output names go through an alias map `{ 'burger-patty': 'patty-beef' }`, because the raw patty doubles as the style reference and keeps its raw name.
  6. Write WebP (quality 80, alphaQuality 90, effort 5) at widths 480 and 960 to `public/food/`.
  7. Record `{w,h}` after padding.
  8. Write the manifest sorted by key.
  9. Print a size table and warn about any topping (`top-*`) 480 file over 15 KB.
- [ ] **Step 6:** Run `npm run images`. Expect 18 pizza-set files plus `pizza-base`, `burger-patty` and `promo-slice-1/2`, each at 480 and 960. Open `public/food/top-basil-960.webp` and `crust-thin-960.webp` on a dark background in the browser and check there's no blue fringe and the watermark is cropped off.
- [ ] **Step 7:** Commit `feat: image pipeline and processed pizza layers` (scripts, `public/food`, manifest, `food.ts`).

### Task 3: Catalog, pricing, deals, schemas [main]

**Files:** create `src/lib/catalog.ts`, `src/lib/pricing.ts`, `src/lib/schemas.ts`, `tests/pricing.test.ts`, `tests/schemas.test.ts`.

**Interfaces (Produces, exact):**
```ts
export type Cents = number;
export type PizzaSize = 'S' | 'M' | 'L';
export type Crust = 'classic' | 'thin' | 'stuffed';
export type Sauce = 'none' | 'tomato' | 'bbq' | 'garlic' | 'pesto';
export type PizzaCheese = 'none' | 'mozzarella' | 'cheddar';
export type PizzaTopping = 'pepperoni' | 'sausage' | 'chicken' | 'mushroom' | 'green-pepper'
  | 'red-onion' | 'olive' | 'jalapeno' | 'corn' | 'basil';
export interface PizzaConfig { product: 'pizza'; size: PizzaSize; crust: Crust; sauce: Sauce;
  cheese: PizzaCheese; extraCheese: boolean; toppings: PizzaTopping[] }
export type Bun = 'brioche' | 'sesame';
export type Patty = 'beef' | 'chicken' | 'veggie';
export type BurgerCheese = 'none' | 'cheddar' | 'swiss';
export type Veg = 'lettuce' | 'tomato' | 'onion' | 'pickles' | 'jalapenos';
export type BurgerSauce = 'ketchup' | 'mayo' | 'bbq' | 'house';
export interface BurgerConfig { product: 'burger'; bun: Bun; patty: Patty; double: boolean;
  cheese: BurgerCheese; bacon: boolean; veg: Veg[]; sauces: BurgerSauce[] }
export type ItemConfig = PizzaConfig | BurgerConfig;
export type DealId = 'pepperoni-classic' | 'double-smash';
export interface Option<T extends string> { id: T; label: string; priceCents: Cents; image?: string }
export interface Deal { id: DealId; title: string; blurb: string; priceCents: Cents;
  preset: ItemConfig; qualifies: (c: ItemConfig) => boolean }
// catalog.ts exports: PIZZA_SIZES, CRUSTS, SAUCES, PIZZA_CHEESES, PIZZA_TOPPINGS, BUNS, PATTIES,
// BURGER_CHEESES, VEGS, BURGER_SAUCES (Option arrays, in display order), MEAT_TOPPINGS,
// SIZE_SCALE: Record<PizzaSize, number>, DEFAULT_PIZZA, DEFAULT_BURGER, DEALS: Record<DealId, Deal>,
// BURGER_BASE_CENTS = 890, MAX_BURGER_SAUCES = 2, DELIVERY_FEE_CENTS = 299, FREE_DELIVERY_FROM_CENTS = 3000
// pricing.ts:
export function priceOf(c: ItemConfig): Cents;
export function linePrice(c: ItemConfig, dealId?: DealId): { unitCents: Cents; discountCents: Cents; dealApplied: boolean };
export function describe(c: ItemConfig): string;
export function orderTotals(lines: { unitCents: Cents; discountCents: Cents; quantity: number }[],
  fulfilment: 'pickup' | 'delivery'): { subtotalCents: Cents; deliveryFeeCents: Cents; totalCents: Cents };
export function formatPrice(c: Cents): string;
// schemas.ts:
export const pizzaConfigSchema, burgerConfigSchema, itemConfigSchema (discriminated on product),
  orderRequestSchema; export type OrderRequest = z.infer<typeof orderRequestSchema>;
```

Values from the spec:
- **Sizes:** S 990 "Small 10″", M 1290 "Medium 12″", L 1590 "Large 14″". `SIZE_SCALE` S 0.82, M 0.91, L 1.
- **Crust:** stuffed 200, the others 0.
- **Extra cheese:** 150, charged only when cheese ≠ none.
- **Toppings:** pepperoni, sausage and chicken 175; the rest 125.
- **Pizza defaults:** `DEFAULT_PIZZA` = M, classic, sauce none, cheese none, no extra cheese, toppings `[]`.
- **Burger defaults:** `DEFAULT_BURGER` = brioche, beef, single, cheese none, no bacon, veg `[]`, sauces `[]`.
- **Burger prices:** double +300. Cheese 100 **per slice** (×2 when double). Bacon 150 once.
- **Deals:**
  - `pepperoni-classic`: "Pepperoni Classic", price 1390, preset L/classic/tomato/mozzarella/[pepperoni]. Qualifies when the config is a pizza with size L and pepperoni in its toppings.
  - `double-smash`: "Double Smash", price 1090, preset sesame/beef/double/cheddar/no bacon/[lettuce, pickles, onion]/[house]. Qualifies when the config is a burger with beef, double and cheddar.
  - The discount is `priceOf(deal.preset) − deal.priceCents`.
- **`describe` format:**
  - Pizza: `"Large 14″ · Thin · Tomato · Mozzarella (extra) · Pepperoni, Olives"`. Sauce none → `"No sauce"`, cheese none → `"No cheese"`, no toppings → the toppings part is omitted.
  - Burger: `"Sesame bun · Double beef · Cheddar · Bacon · Lettuce, Pickles · House sauce"`. Omit cheese/bacon/veg/sauce parts when they're absent. Two sauces → `"Ketchup & Mayo"`.
- **Order request schema:** `{ clientOrderId: uuid, customer: { name: 1–60 chars trimmed, phone: 7–20 chars of digits/space/+/-/() }, fulfilment: 'pickup'|'delivery', address?: string (required, ≥ 5 chars, when delivery), note?: ≤ 300 chars, items: 1–30 of { config: itemConfig, dealId?: DealId, quantity: int 1–20 } }`.
- **Config schemas:** toppings and veg are unique arrays, sauces max 2 and unique, all enums strict.

- [ ] **Step 1: Failing tests**, `tests/pricing.test.ts`:
  - `plain default pizza costs 1290`.
  - `L stuffed + extra mozzarella + pepperoni + olive = 1590+200+150+175+125 = 2240`.
  - `extra cheese free when cheese none`: L, cheese none, extraCheese true = 1590.
  - `default burger 890`, `double + cheddar + bacon = 890+300+200+150 = 1540`, `single swiss = 990`.
  - `pepperoni-classic applies`: preset → `{unitCents:1765, discountCents:375, dealApplied:true}`. With an extra olive added → unit 1890, discount 375.
  - `deal discount dropped when core broken`: preset but size M → discount 0, `dealApplied:false`.
  - `double-smash preset unit 1390 discount 300`.
  - `delivery fee 299 under 3000, 0 at 3000, 0 for pickup`, using lines in `orderTotals`. Check `subtotal = Σ (unit − discount) × qty`.
  - `formatPrice(1290) === "$12.90"`, `formatPrice(5) === "$0.05"`.
  - The two exact `describe` strings above.
- [ ] **Step 2:** `tests/schemas.test.ts`:
  - `burger with 3 sauces invalid`.
  - `duplicate topping invalid`.
  - `delivery without address invalid`.
  - `pickup without address valid`.
  - `quantity 0 invalid`.
  - `unknown topping invalid`.
- [ ] **Step 3:** `npm test` → FAIL.
- [ ] **Step 4:** Implement the three files.
- [ ] **Step 5:** `npm test` → all PASS.
- [ ] **Step 6:** Commit `feat: catalog, pricing, deals and schemas`.

### Task 4: Topping scatter [main]

**Files:** create `src/lib/scatter.ts`, `tests/scatter.test.ts`.

**Interfaces:**
- Produces `export interface Placement { topping: PizzaTopping; key: string; x: number; y: number; rotation: number; scale: number }`. Here x and y are in [-1, 1] relative to the cheese radius, rotation is in degrees, and key = `${topping}-${i}`.
- Produces `placeToppings(toppings: PizzaTopping[]): Placement[]`.
- Produces `TOPPING_POINTS: Record<PizzaTopping, {x,y}[]>`, computed once at module load.

Algorithm (the tests don't determine it):
1. Seeded `mulberry32(20261211)`.
2. Generate 80 points inside radius 0.86 with **Mitchell's best-candidate**: each point is the best of 24 random candidates, the one maximising min-distance to the existing points.
3. Assign them to the 10 toppings by round-robin **greedy farthest-point**: in `PIZZA_TOPPINGS` order, each topping in turn takes the unassigned point that maximises its min-distance to that topping's own already-chosen points (the first pick is the unassigned point nearest the angle `i × 36°` at radius 0.5).
4. Per piece: rotation from the PRNG (0–360), scale 0.92–1.08.

Placements depend only on the topping, never on what else is selected, so toggling one topping never moves another.

- [ ] **Step 1: Failing tests:**
  - `deterministic`: two calls give deep-equal results.
  - `8 pieces per topping`.
  - `all inside radius`: x²+y² ≤ 0.86² + 1e-9.
  - `min distance across all 80 points ≥ 0.12`.
  - `stable under selection`: the pepperoni placements in `placeToppings(['pepperoni'])` equal those in `placeToppings(['olive','pepperoni','basil'])`.
  - `empty → []`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npm test` → PASS. (If min distance < 0.12, raise the candidate count. Don't loosen the test.)
- [ ] **Step 5:** Commit `feat: deterministic topping scatter`.

### Task 5: URL config + cart store [sonnet]

**Files:** create `src/lib/url-config.ts`, `src/store/cart.ts`, `tests/url-config.test.ts`, `tests/cart.test.ts`.

**Interfaces:**
- Consumes Task 3 types, defaults, schemas and `DEALS`.
- Produces `configToSearch(c: ItemConfig): string` (no leading `?`, stable key order, list values comma-joined, defaults omitted).
- Produces `configFromSearch<P extends 'pizza'|'burger'>(product: P, params: URLSearchParams): P extends 'pizza' ? PizzaConfig : BurgerConfig`. Keys: pizza `size crust sauce cheese x top`; burger `bun patty dbl cheese bacon veg sauce`; booleans as `1`.
- Produces `dealFromSearch(params): DealId | undefined`.
- Produces `export interface CartItem { id: string; config: ItemConfig; dealId?: DealId; quantity: number }`.
- Produces `useCart` (zustand + persist, key `cc-cart`, version 1): `{ items: CartItem[]; add(config, dealId?): string; update(id, config, dealId?): void; setQty(id, q): void; remove(id): void; clear(): void }`.
- Produces `cartLines(items) → (CartItem & ReturnType<typeof linePrice>)[]`.
- Produces `cartCount(items): number`.

- [ ] **Step 1: Failing tests:**
  - `roundtrip`: for 3 sample configs, `configFromSearch(p, new URLSearchParams(configToSearch(c)))` deep-equals c.
  - `parses garbage params safely`: `size=XL&top=foo,pepperoni,pepperoni&sauce=` gives DEFAULT_PIZZA with toppings `['pepperoni']`.
  - `burger sauces capped at 2` (`sauce=ketchup,mayo,bbq` keeps the first 2).
  - Cart: `add returns id, qty 1`; `add same config twice makes two lines` (no merging; simple and predictable); `setQty 0 removes`; `update replaces config, keeps id`; `drops invalid persisted items`: the persist `merge` validates each item with `itemConfigSchema` and quantity 1–20, and drops failures. Test by calling the exported `sanitizeItems(raw: unknown): CartItem[]`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement. Use `crypto.randomUUID()` for ids. The persist `merge` uses `sanitizeItems`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: url config and persisted cart`.

### Task 6: Pizza builder page [main]

**Files:**
- Create `src/components/FoodImage.tsx` and `src/components/pizza/PizzaPreview.tsx`.
- Create `src/components/builder/{BuilderShell,OptionGroup,Chip,StickyBar,DealBadge}.tsx`.
- Create `src/app/pizza/page.tsx` (a server wrapper that awaits `searchParams`) and `src/app/pizza/PizzaBuilder.tsx` (client).
- Create `src/components/CartButton.tsx` (header cart icon with count; opens the drawer in Task 9. Until then it links to `/cart`).

**Interfaces:**
- Consumes Tasks 2–5.
- Produces `BuilderShell({ preview, children, totalCents, discountCents, ctaLabel, onAdd, dealTitle? })`: a pinned preview at the top ~45vh on mobile and a left column at ≥ 1024 px, scrolling options, and `StickyBar` at the bottom.
- Produces `OptionGroup({ title, hint?, children })`.
- Produces `Chip({ selected, disabled?, onClick, label, priceCents?, image? })`.
- Produces `PizzaPreview({ config }: { config: PizzaConfig })`.

Layer layout constants (tune visually, live in `PizzaPreview`):
- Crust 100% of the stage.
- Sauce diameter: classic 80%, thin 88%, stuffed 76%. Cheese = sauce × 0.94.
- Topping sprite widths as % of the stage: default 12, corn 9, sausage 10, basil 11.
- The whole pizza is scaled by `SIZE_SCALE`.

Behaviour:
- State is `useState<PizzaConfig>`, initialised from the URL (`configFromSearch`, plus the deal preset when `?deal=`, plus the cart item when `?edit=<id>`).
- Every change calls `router.replace('?' + configToSearch(...), { scroll: false })`.
- **Animations:** toppings use `AnimatePresence`; enter is from `y:-24, scale:1.25, opacity:0` with a spring (stiffness 500, damping 26) and a 40 ms stagger by index; exit is to `y:-12, opacity:0` over 150 ms. Sauce and cheese cross-fade (220 ms) with the new layer scaling 0.94 → 1. Size changes spring-scale the stage.
- Toppings get `filter: drop-shadow(0 2px 2px rgb(0 0 0 / .25))`.
- With reduced motion (`useReducedMotion()`), all durations are 0.
- Groups, in order: Size, Crust, Sauce, Cheese (+ Extra cheese toggle, disabled when cheese is none), Toppings (multi-select, with a thumbnail per chip and the price shown).
- **CTA:** "Add to cart · $X". After adding, show a toast "Added to cart" with a "View cart" link and reset the builder to the plain base. In edit mode the CTA reads "Update item", saves, and routes to `/cart`.
- **Deals:** the `DealBadge` shows "Pepperoni Classic — save $3.75" while `linePrice(...).dealApplied`. When the deal is lost: a one-time note "Deal removed: needs Large + Pepperoni", and the `dealId` is cleared from state.
- Preview alt text = `describe(config)`.

- [ ] **Step 1:** Build the components and the page.
- [ ] **Step 2:** `npm run build` → no type errors.
- [ ] **Step 3: Verify** at 390×844 in the browser:
  - `/pizza` shows a plain crust.
  - Tomato makes sauce appear. Mozzarella makes cheese appear.
  - Pepperoni drops 8 pieces in with a stagger.
  - Olive adds 8 more without moving the pepperoni.
  - Tapping pepperoni 5 times fast ends in a consistent state.
  - Size L grows the pizza. The total reads $17.65 for L + tomato + mozzarella + pepperoni.
  - `/pizza?deal=pepperoni-classic` shows the badge and $13.90. Switching to M shows the removal note.
  - Emulate reduced motion: changes are instant.
- [ ] **Step 4:** Commit `feat: pizza builder with live layered preview`.

### Task 7: Burger stack + burger builder page [main]

**Files:**
- Create `src/lib/burger-stack.ts` and `tests/burger-stack.test.ts`.
- Create `src/components/burger/BurgerPreview.tsx` and `src/components/burger/BurgerPlaceholder.tsx`.
- Create `src/app/burger/page.tsx` and `src/app/burger/BurgerBuilder.tsx`.

**Interfaces:**
- Consumes Tasks 2, 3, 5 and 6 (`BuilderShell`, `OptionGroup`, `Chip`).
- Produces `export interface BurgerLayer { id: string; image: string; kind: 'bun'|'patty'|'cheese'|'bacon'|'veg'|'sauce'; sauce?: BurgerSauce }`.
- Produces `layersFor(c: BurgerConfig): BurgerLayer[]`, bottom-up.
- Produces `export const LAYER_METRICS: Record<string, { thickness: number }>`, the visible thickness as a fraction of the stack width, keyed by `image` (sauce keyed `sauce`).
- Produces `computeStack(layers: BurgerLayer[]): { id: string; bottom: number }[]`, where `bottom` is in stack-width units and is the cumulative sum of the thicknesses below.

Layer order:
1. `bun-bottom`
2. sauce `sauces[1]` (if any)
3. `patty-<p>` id `patty-1`
4. `cheese-<c>-slice` id `cheese-1`
5. if double: `patty-2`, `cheese-2`
6. `bacon`
7. veg in the order lettuce, tomato, onion, pickles, jalapenos
8. sauce `sauces[0]` (if any)
9. `bun-<bun>-top`

Ids are stable strings (for example `veg-lettuce`, `sauce-top`), so Motion `layout` animates the reflow.

- [ ] **Step 1: Failing tests:**
  - `default order`: ids = `['bun-bottom','patty-1','bun-top']`.
  - `double adds patty-2 above cheese-1`.
  - `sauces placement`: `['ketchup','mayo']` puts mayo directly above bun-bottom and ketchup directly below bun-top.
  - `bottoms strictly increasing`.
  - `double raises top bun by patty+cheese thickness`.
  - `removing lettuce lowers every layer above it`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement `burger-stack.ts`. Start values (tune visually later): bun-bottom 0.20, patty 0.16, cheese slice 0.03, bacon 0.05, lettuce 0.06, tomato 0.06, onion 0.03, pickles 0.03, jalapenos 0.03, sauce 0.02, top bun 0.34.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Build `BurgerPreview` and `BurgerPlaceholder`:
  - Each layer is absolutely positioned at `bottom: layer.bottom × width` and wrapped in `motion.div layout`.
  - Enter is from `y: -40, opacity: 0` with a spring; exit fades upward.
  - `zIndex` is the stack order.
  - When `hasFood(layer.image)` is false, render `BurgerPlaceholder kind` instead: an SVG with brand-tinted shapes (bun = golden dome or base, patty = dark-brown rounded slab, cheese = yellow drape, lettuce = green wave, tomato = red slices, onion = purple rings, pickles = olive discs, bacon = wavy red-brown strips).
  - Sauces are always SVG drips: ketchup `#B3261E`, mayo `#F4EBD0`, bbq `#5A2A14`, house `#E89A3C`.
- [ ] **Step 6:** Builder page. Groups: Bun, Patty (+ a Single/Double segmented control), Cheese, Extras (Bacon), Veg (multi), Sauces (multi, max 2: the unselected chips are disabled at 2, with the hint "Pick up to 2"). It uses the same CTA, edit and deal behaviour as the pizza builder, with the deal note "Deal removed: needs Double beef + Cheddar".
- [ ] **Step 7: Verify** at 390×844:
  - Default is bun / patty / bun.
  - Double drops a second patty and the top bun rises smoothly.
  - Cheddar adds a slice per patty, and the total updates ($8.90 → $11.90 → $13.90).
  - Removing lettuce lowers the stack.
  - A third sauce is disabled.
  - `/burger?deal=double-smash` shows $10.90.
- [ ] **Step 8:** Commit `feat: burger builder with stacked layer preview`.

### Task 8: Home: hero slider, tilt, promos [main]

**Files:**
- Create `src/components/home/{HeroSlider,HeroSlide,useTilt,PromoBanner,HowItWorks,WingsSoonSheet}.tsx`.
- Modify `src/app/page.tsx`.

**Interfaces:**
- Consumes `FoodImage`, `hasFood`, `DEALS`, `formatPrice`, `PizzaPreview` (fallback art).
- Produces `useTilt(ref): { rotateX: MotionValue<number>; rotateY: MotionValue<number> }`. Max ±8°. Pointer on fine pointers. `deviceorientation` (gamma/beta, clamped, smoothed with `useSpring`) where it's available without a permission prompt. Otherwise, and on iOS, an idle float (CSS keyframes, a 6 s ±4 px translate). With reduced motion: 0.

Slides:

| Slide | Kicker | Headline | Price | Button | Art |
|---|---|---|---|---|---|
| pizza | "Made the way you like it" | *"Your pizza, built slice by slice."* | from $9.90 | Customize & Order → `/pizza` | `hero-pizza` |
| burger | "Stacked to order" | *"Build the burger you're craving."* | from $8.90 | Customize & Order → `/burger` | `hero-burger` |
| wings | "Sauced your way" | *"Wings, your heat, your dips."* | from $7.90 | Customize & Order → opens `WingsSoonSheet` ("Wings builder coming soon — try a pizza or burger") | `hero-wings` |

- **Art fallbacks** when the hero image is missing: pizza uses `PizzaPreview` of the `pepperoni-classic` preset; burger uses `BurgerPreview` of the double-smash preset; wings uses a soft basil-tinted circle with "Coming soon".
- **Slider:** a horizontal `overflow-x: auto; scroll-snap-type: x mandatory` row, with one 100vw slide each. Dots and prev/next buttons (prev/next only shown at ≥ 768 px) scroll with `scrollTo`. The active dot comes from an IntersectionObserver.
- **Parallax:** per slide, 3 loose sprites (`top-basil`, `top-pepperoni`, `top-olive`) translate at different rates from the slider's `useScroll({ container })`.
- **Image loading:** only slide 1's art is `loading="eager"` + `fetchPriority="high"`; the others are lazy.
- **Below the hero:** two `PromoBanner`s (title, blurb, deal price, `promo-slice-1` art for the pizza deal and a burger placeholder for double-smash) linking to `/pizza?deal=pepperoni-classic` and `/burger?deal=double-smash`. Then `HowItWorks` (3 steps: Choose · Watch it build · Order).
- **Header** (shared, in layout): the "Crust & Co." wordmark in Fraunces and `CartButton`.

- [ ] **Step 1:** Build it.
- [ ] **Step 2:** `npm run build` passes.
- [ ] **Step 3: Verify** at 390×844:
  - Swiping snaps slide by slide and the dots follow.
  - The buttons route correctly; wings opens the sheet.
  - The promos open the pre-filled builders with the deal badge.
  - At 1280 px, pointer tilt works and the arrows show.
  - With reduced motion, there's no tilt and no float.
  - The Network panel shows slide 2/3 art isn't requested until you swipe near it.
- [ ] **Step 4:** Commit `feat: home hero slider with tilt and promo deals`.

### Task 9: Cart drawer + cart page [sonnet]

**Files:**
- Create `src/components/cart/{CartDrawer,CartLine,CartSummary}.tsx`, `src/store/ui.ts` (`useUI: { cartOpen: boolean; openCart(); closeCart() }`) and `src/app/cart/page.tsx`.
- Modify `CartButton` to open the drawer, and `layout.tsx` to mount the drawer.

**Interfaces:**
- Consumes `useCart`, `cartLines`, `orderTotals`, `describe`, `formatPrice`, `PizzaPreview`/`BurgerPreview` (as small thumbnails: a 64 px stage, animations off via a `static` prop added to both previews).
- Produces `CartSummary({ fulfilment })`: the subtotal, delivery fee and total rows, plus "Add $X more for free delivery" when delivery is chosen and the subtotal is under 3000.

Behaviour:
- **The drawer** is a bottom sheet on mobile and a right panel on desktop. It closes on Esc, on backdrop click and on route change, and traps focus.
- **Each line:** the thumbnail, the product name, `describe()`, the deal badge if applied, a −/+ quantity control (1–20), Edit (→ `/pizza?edit=<id>` or `/burger?edit=<id>`), and Remove.
- **Empty state:** "Your cart is empty" with buttons to build a pizza or a burger.
- **Footer:** `CartSummary` (pickup assumed) and "Checkout" → `/checkout`.
- **Persistence:** the cart is read after hydration only (zustand persist `skipHydration` + a `rehydrate()` in an effect) to avoid a hydration mismatch.

- [ ] **Step 1:** Build it.
- [ ] **Step 2:** `npm run build` passes.
- [ ] **Step 3: Verify:**
  - Add a pizza and a burger; the header count shows 2.
  - The drawer lists both with thumbnails.
  - + increases the totals; − at 1 is disabled; Remove works.
  - Edit opens the builder pre-filled, "Update item" returns to `/cart` with the changes, and it's the same line (not a new one).
  - A reload keeps the cart.
  - Paste `localStorage.setItem('cc-cart', '{"state":{"items":[{"id":"x","config":{"product":"pizza","size":"XL"},"quantity":1}]},"version":1}')` and reload: the page works and the cart is empty.
- [ ] **Step 4:** Commit `feat: cart drawer and cart page with edit`.

### Task 10: Database + orders API [sonnet]

**Files:**
- Create `drizzle.config.ts`, `src/db/schema.ts`, `src/db/index.ts`, `src/db/orders.ts`, `drizzle/` (generated), `src/app/api/orders/route.ts` and `tests/orders.test.ts`.

**Interfaces:**
- Consumes `orderRequestSchema`, `linePrice`, `describe`, `orderTotals`.
- Produces the tables:
  - `orders`: id serial pk; number text unique; client_order_id uuid unique; customer_name; phone; fulfilment; address null; note null; status text default `'placed'`; subtotal_cents, delivery_fee_cents, total_cents int; created_at timestamptz default now.
  - `order_items`: id serial pk; order_id fk cascade; product; config jsonb; deal_id null; summary; unit_price_cents; discount_cents; quantity.
- Produces `getDb(): Promise<Db>`. It uses Neon (`drizzle-orm/neon-http`) when `process.env.DATABASE_URL` is set, otherwise PGlite at `.data/pglite` (`drizzle-orm/pglite`), with migrations from `drizzle/` applied once per process via the matching migrator.
- Produces `createTestDb()` (in-memory PGlite + migrations) for tests.
- Produces `createOrder(db, req: OrderRequest): Promise<{ number: string; totalCents: number }>`.
- Produces `getOrder(db, number: string): Promise<(Order & { items: OrderItem[] }) | null>`.
- Produces `POST /api/orders`: 201 `{ number, totalCents }`; 400 `{ error: 'invalid', issues }`; 500 `{ error: 'server' }`.

Behaviour:
- `createOrder` re-prices every line with `linePrice(config, dealId)` (an invalid deal gives no discount, silently), computes totals with `orderTotals`, and inserts the order and its items.
- **Idempotency:** if `client_order_id` already exists, it returns the existing order's number and total without inserting.
- **Order number:** `CC-` + 4 random digits; on a unique violation, retry up to 5 times.

- [ ] **Step 1:** `npm i drizzle-orm@0.45 @neondatabase/serverless@1.2 @electric-sql/pglite@0.6` and `npm i -D drizzle-kit@0.31`. Add `"db:generate": "drizzle-kit generate"`.
- [ ] **Step 2: Failing tests** with `createTestDb()`:
  - `creates order with server prices`: a request whose item is the pepperoni-classic preset with dealId and quantity 2 stores unit 1765 and discount 375; total 2780; fulfilment pickup.
  - `server ignores invalid deal`: preset size M + dealId → discount 0.
  - `delivery fee applied`: a single default burger, delivery → total 890 + 299.
  - `same clientOrderId returns same order`: two calls give the same number, and the row count is 1.
  - `getOrder returns items`.
  - `number format`: matches `/^CC-\d{4}$/`.
- [ ] **Step 3:** `npm test` → FAIL.
- [ ] **Step 4:** Implement the schema, run `npm run db:generate`, then implement `index.ts`, `orders.ts` and the route (Zod `safeParse` on `await req.json()`).
- [ ] **Step 5:** `npm test` → PASS.
- [ ] **Step 6:** Commit `feat: orders database and API`.

### Task 11: Checkout + confirmation [sonnet]

**Files:** create `src/app/checkout/page.tsx` (client form), `src/app/order/[number]/page.tsx` (server component) and `src/app/order/[number]/not-found.tsx`.

**Interfaces:** Consumes `useCart`, `CartSummary`, `orderRequestSchema`, `getDb` and `getOrder`.

Checkout:
- A "Test order — no payment is taken" banner.
- Fields: name, phone, a Pickup/Delivery segmented control, an address textarea (only shown for delivery), and a note.
- `CartSummary` reflects the chosen fulfilment.
- `clientOrderId` is generated once per checkout visit (`useRef(crypto.randomUUID())`).
- Validate client-side with the same schema. Show field errors inline, under the fields, in tomato.
- **"Place order":** the button is disabled and reads "Placing…" while pending. It then POSTs. On 201 it runs `clear()` and `router.replace('/order/' + number)`. On failure it shows "Couldn't place your order — please try again." and keeps the cart.
- An empty cart redirects to `/cart`.

Confirmation:
- Awaits `params`, then calls `getOrder`, or `notFound()` if there's no order.
- Shows "Order CC-1234 placed 🎉", the items with summaries and line totals, the subtotal, fee and total, and a 3-step status timeline (Placed ● → Preparing ○ → Ready ○).
- "Back to menu" link.

- [ ] **Step 1:** Build it.
- [ ] **Step 2:** `npm run build` passes.
- [ ] **Step 3: Verify (end-to-end)** at 390×844:
  - Build a pizza and add it, take the burger deal, open the cart, check out.
  - Delivery with no address shows an inline error; fill it in.
  - Double-tap Place order: only one order is created (check the row count with a quick script or Drizzle Studio).
  - The confirmation shows the server totals, which match the cart.
  - The cart is now empty.
  - `/order/CC-0000` shows the not-found page.
- [ ] **Step 4:** Commit `feat: checkout and order confirmation`.

### Task 12: Polish, performance, accessibility, README [main]

**Files:** modify as needed. Create `README.md` (replacing the scaffold one) and `docs/images.md` (how to add images: prompts → `assets-raw/` → `npm run images`).

- [ ] **Step 1:** Run Lighthouse (mobile) on `/`, `/pizza` and `/burger` against `npm run build && npm start`. Fix until Performance ≥ 90 and Accessibility ≥ 95. The likely levers: image `sizes`, lazy art, the font subset, and dynamically importing `WingsSoonSheet` and `CartDrawer`.
- [ ] **Step 2:** Keyboard pass: tab through the builder, cart and checkout. Every control is reachable, focus is visible, and the drawer traps and restores focus.
- [ ] **Step 3:** If ChatGPT and Gemini layers look visibly mismatched in colour on the pizza, add a per-image `modulate` (brightness/saturation) table to `process-images.mjs` and re-run. Skip this if they don't.
- [ ] **Step 4:** Write the README:
  - what it is
  - live URL (placeholder until Task 13)
  - features
  - stack
  - local setup (`npm i`, `npm run dev`; PGlite needs no DB setup; `DATABASE_URL` for Neon)
  - scripts
  - project structure
  - roadmap (Phases 1b/2/3)
- [ ] **Step 5:** Commit `chore: performance, accessibility and docs`.

### Task 13: Deploy to Vercel + Neon [main, needs the user]

- [ ] **Step 1:** Push `main` to GitHub (`git push -u origin main`). This needs the user's GitHub credentials; ask first.
- [ ] **Step 2:** The user runs `! npx vercel login`. Link the project (`npx vercel link`).
- [ ] **Step 3:** Provision Neon through the Vercel Marketplace (load the `vercel:marketplace` skill first). Then `npx vercel env pull .env.local` and apply migrations against Neon (`drizzle-kit migrate` with `DATABASE_URL`).
- [ ] **Step 4:** Deploy with `npx vercel --prod`.
- [ ] **Step 5:** On the live URL, on the user's phone or at 390×844: swipe, build, cart, place an order. The confirmation page loads, and the row is in Neon.
- [ ] **Step 6:** Put the live URL in the README and commit `docs: add live URL`.

---

**Later (separate plans):** Phase 1b wings builder (needs Set D), Phase 2 AI assistant, Phase 3 admin.
