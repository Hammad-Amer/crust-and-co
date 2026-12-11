# Adding food images

Every food picture in the app (crusts, sauces, cheeses, toppings, burger layers, hero shots) is a photo with a
transparent background, stacked and moved in the browser. This guide covers how a new photo gets from a prompt
to the screen.

```
prompt pack  ->  assets-raw/<name>.png|.jpg  ->  npm run images  ->  public/food/<name>-<width>.webp
                                                                  +  src/generated/food-manifest.json
```

## 1. Generate the photo

The prompts live in two packs in the project root:

- `image-prompts.txt` for ChatGPT, which can produce a real transparent background (save as **PNG**).
- `image-prompts-gemini.txt` for Gemini, which can't, so each prompt asks for a **solid pure blue (#0000FF)**
  background that the pipeline removes afterwards (see below).

Both packs use the same file names, so the two tools can be mixed freely. Each set (A pizza, B burger, C hero,
D wings) is made in one chat with the set's reference image attached first (`pizza-base.png` for A, C and D,
`burger-patty.png` for B), so the lighting, colour and camera angle match across the set. Pizza and wings are shot
top-down; burger layers are a side view about 15° from above.

Always use the full-size download, never a screenshot.

## 2. Save it in `assets-raw/`

`assets-raw/` holds the original files. It is not committed (the processed WebP files are).

Naming rules:

- Use the exact name from the prompt pack: lowercase, words joined by dashes, e.g. `top-green-pepper.png`,
  `bun-sesame-top.png`, `hero-wings.jpg`.
- The extension says how the background is handled:
  - **`.png`**: the image already has a transparent background and is used as is.
  - **`.jpg` / `.jpeg`**: the image is on a flat blue background, which is keyed out. If Gemini hands you a PNG
    with a blue background, save or rename it as `.jpg` so the blue gets removed.
- Files with `-keyed` in the name are ignored (handy for keeping test exports next to the originals).
- `burger-patty` (the burger style reference) is published as `patty-beef`.

The name decides how an image is treated:

| Name starts with                                    | Becomes                                                    |
| --------------------------------------------------- | ---------------------------------------------------------- |
| `top-`                                              | a topping sprite: 160 and 320 px wide                      |
| `hero-`                                             | a hero photo: 480, 720 and 960 px wide                     |
| anything else                                       | a full-size layer: 480 and 720 px wide, at a lower quality |

Every image also gets a 96 px thumbnail (option chips and cart thumbnails). Most images are padded to a square
around the food so layers line up on the pizza; burger layers and side-on shots (`bun-`, `patty-`, `lettuce`,
`tomato`, `onion`, `pickles`, `bacon`, `jalapenos`, the cheese slices, `hero-burger`, `hero-wings`) keep their own
shape.

## 3. Run the pipeline

```bash
npm run images
```

For each file in `assets-raw/` the script:

1. keys out the blue background (`.jpg` / `.jpeg` only) and removes any blue colour spill on the edges;
2. trims the empty space around the food;
3. pads it to a square where the table above says so;
4. writes WebP files `public/food/<name>-<width>.webp` (thumbnail and each width);
5. writes `src/generated/food-manifest.json` with each image's size and widths, and deletes outputs that no longer
   have a source.

It prints a table of every image with its size in KB and warns when a topping sprite is heavier than it should be.
Commit the changed files in `public/food/` and the manifest.

The app picks up a new image as soon as it is in the manifest; nothing else needs to change for images that are
already in the catalog (`src/lib/catalog.ts`):

- On the pizza, every crust, sauce, cheese and topping already has its image.
- The burger builder draws its layers until **every** layer of the current build has a photo, then switches to the
  photos; an option group gets photo thumbnails once every pictured option in it has one.
- A hero slide shows a built preview (or a placeholder for wings) while its `hero-` photo is missing.

## Images still to come

### Set B: burger (side view, about 15° from above)

`patty-beef` is in (from `burger-patty.png`). Still to come:

- `bun-bottom.png`
- `bun-brioche-top.png`
- `bun-sesame-top.png`
- `patty-chicken.png`
- `patty-veggie.png`
- `cheese-cheddar-slice.png`
- `cheese-swiss-slice.png`
- `lettuce.png`
- `tomato.png`
- `onion.png`
- `pickles.png`
- `bacon.png`
- `jalapenos.png`

### Set D: wings (top-down), for the Phase 1b wings builder

- `wing-buffalo.png`
- `wing-bbq.png`
- `wing-honey-garlic.png`
- `wing-lemon-pepper.png`
- `wing-plain.png`
- `dip-ranch.png`
- `dip-blue-cheese.png`
- `dip-honey-mustard.png`
- `dip-bbq.png`
- `wings-board.png`

(With the Gemini pack, any of these can be a `.jpg` on blue instead.)
