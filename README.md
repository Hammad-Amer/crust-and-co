# Crust & Co.

A mobile-first food-ordering demo for a pizza and burger kitchen. You build your own pizza or burger and watch it
come together on screen, choice by choice: the crust, sauce, cheese and every topping land on a real-looking pizza,
and a burger stacks up layer by layer. Then you add it to the cart, edit it, and place a test order that is saved
in a database and confirmed with an order number.

It is built to feel premium and stay light on a phone: the food is made of small compressed photo layers moved
with transforms only, everything works without animation, and the menu is usable with reduced motion turned on.

**Live demo:** <https://crust-and-co-omega.vercel.app>

<p align="center">
  <img src="docs/screenshots/home.webp" width="200" alt="Home page: swipeable hero with a pepperoni pizza and a Customize &amp; Order button">
  <img src="docs/screenshots/pizza.webp" width="200" alt="Pizza builder: pepperoni, mushroom, green pepper and basil shown on the pizza">
  <img src="docs/screenshots/burger.webp" width="200" alt="Burger builder: double beef patty stack with cheddar, bacon and salad">
  <img src="docs/screenshots/cart.webp" width="200" alt="Cart with a large pizza and a double burger, total $36.80">
</p>

> **Test orders only.** Checkout takes no payment. An order is saved so you can see it confirmed, and nothing is
> charged.

## Features

- **Home** with a swipeable hero (pizza, burger, wings) that works with native scroll snapping before any script
  loads, a gentle tilt and parallax on top, and deal banners that open the matching build.
- **Pizza builder:** size, crust, sauce, cheese (plus extra cheese) and any of ten toppings. Each choice appears on
  the pizza right away; toppings are scattered evenly and keep their place when the crust or size changes.
- **Burger builder:** bun, single or double patty, cheese, bacon, veg and up to two sauces, shown as a side-on
  stack. Drawn layers stand in until the burger photos arrive, then the real photos take over automatically.
- **Deals** that apply when a build qualifies, with the saving shown on the builder, in the cart and at checkout.
- **Live total** with an "Add to cart" bar always within thumb reach.
- **Cart** as a drawer on any page and as a full page: change quantities, remove lines, or **edit** an item, which
  reopens the builder with its choices. The cart is saved in the browser.
- **Checkout** in a few taps: name, phone, pickup or delivery (with a free-delivery threshold) and a note. The
  server re-validates the order and recomputes every price from the catalog; the browser's totals are never
  trusted.
- **Order confirmation** with the order number, the items and a status timeline.
- **Accessible:** real buttons and links with names, visible focus rings, a skip link, focus kept inside open
  sheets and returned on close, a politely announced total, AA colour contrast, and full use with reduced motion.

## Stack

- [Next.js 16](https://nextjs.org) (App Router, Cache Components, Turbopack) with React 19 and TypeScript
- Tailwind CSS v4
- [Motion](https://motion.dev) for the builder animations, loaded lazily so it stays out of the first paint
- Zustand for the cart (persisted to `localStorage`)
- Zod for order validation on the server and the checkout form
- Drizzle ORM with Postgres: [PGlite](https://pglite.dev) locally (no setup), [Neon](https://neon.tech) in
  production
- sharp for the image pipeline (raw photos to small transparent WebP layers)

## Local setup

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Then open <http://localhost:3000>.

That is all: with no database configured, orders go to an embedded PGlite database stored in `.data/pglite`
(created and migrated on the first order). Delete that folder to start fresh.

To use a real Postgres database (Neon), set `DATABASE_URL` before starting, for example in `.env.local`:

```bash
DATABASE_URL=postgres://user:password@host/dbname?sslmode=require
```

Apply the migrations in `drizzle/` to that database once, and again after every schema change:

```bash
npm run db:migrate
```

(PGlite applies them by itself; Neon does not, so requests never wait on a migration check.)

## Scripts

| Script                | What it does                                                                         |
| --------------------- | ------------------------------------------------------------------------------------ |
| `npm run dev`         | Development server with hot reload                                                   |
| `npm run build`       | Production build                                                                     |
| `npm start`           | Serve the production build (`npm start -- -p 3200` for another port)                 |
| `npm run lint`        | ESLint                                                                               |
| `npm run images`      | Turn the raw photos in `assets-raw/` into WebP layers in `public/food/` (see below) |
| `npm run db:generate` | Generate a new SQL migration after changing `src/db/schema.ts`                       |
| `npm run db:migrate`  | Apply `drizzle/` migrations to the Postgres in `DATABASE_URL` (reads `.env.local`)   |

Tests are kept local to the development machine and are not part of this repository.

## Images

The food is photography generated from the prompt packs in `image-prompts.txt` and `image-prompts-gemini.txt`,
saved to `assets-raw/` (not committed), and processed by `npm run images` into `public/food/` plus a manifest the
app reads. Every image comes in a tiny thumbnail and two or three widths, so a phone only downloads what it shows.
See [docs/images.md](docs/images.md) for naming rules, the blue-background workflow and the images still to come.

## Project structure

```
src/
  app/                    routes (App Router)
    page.tsx              home: hero slider, deals, how it works
    pizza/  burger/       the builders (server shell + client builder)
    cart/                 full cart page
    checkout/             checkout form
    order/[number]/       order confirmation
    api/orders/           POST /api/orders: validate, price and store an order
  components/
    builder/              shared builder frame, option chips, sticky total bar
    pizza/  burger/       the layered previews and option groups
    cart/                 cart drawer, lines and summary
    home/                 hero slider, slides, deal banners, wings sheet
    motion/               lazy Motion features
    Sheet.tsx             accessible bottom sheet / side panel
  lib/
    catalog.ts            every product, option, price, deal and image key (single source of truth)
    pricing.ts            prices, deals, totals and item descriptions
    schemas.ts            Zod schemas for orders (server and checkout)
    config-guard.ts       light validation of saved cart items in the browser
    scatter.ts            even, stable topping placement
    burger-stack.ts       burger layer order and heights
    url-config.ts         builder state <-> URL query
    food.ts               image URLs from the generated manifest
  store/                  cart and UI state (Zustand)
  db/                     Drizzle schema, connection (PGlite or Neon) and order queries
  generated/              food-manifest.json, written by `npm run images`
scripts/                  image pipeline
drizzle/                  SQL migrations
public/food/              processed WebP images
docs/                     design spec, plan and the image guide
```

## Roadmap

| Phase   | Scope                                                                                                     |
| ------- | --------------------------------------------------------------------------------------------------------- |
| **1**   | This demo: hero, pizza and burger builders, cart, checkout with a saved test order, confirmation.         |
| **1b**  | Wings builder, once the wings photos (Set D) are in. Until then the wings slide opens a "coming soon".    |
| **2**   | Shopping assistant: order in plain language, driving the same builder state; recommendations; order status questions. |
| **3**   | Admin panel: sign-in, order management (cancel, modify, track), stock and back-orders, customers, products and pricing in the database, sales analytics. |
