# Recipe Finder by Ingredients

A Vue 3 + TypeScript single-page app that finds recipes from the ingredients you already have, powered by the [Spoonacular API](https://spoonacular.com/food-api).

Type what is in your pantry, get real recipes ranked by how much of each one you can already cook, and open a recipe for its real ingredient list and real instructions. If the API cannot be reached, the app says so and shows nothing at all — it never falls back to invented recipes, ratings or instructions.

**Live demo:** [recipe-finder-by-ingredients.vercel.app](https://recipe-finder-by-ingredients.vercel.app)

## Features

- Ingredient search with de-duplicated chips and a category select
- Match percentage per result, derived strictly from the API's own used/missed counts
- Recipe detail view: ingredients needed, ordered instructions, diets, time and servings
- Bookmarks persisted in `localStorage`
- Explicit, honest unavailable states for both the results grid and the detail view
- Responsive layout from 320 px up; keyboard operable, with one visible focus ring everywhere
- Serverless API proxy (`api/proxy.ts`) that keeps the Spoonacular key off the client, allow-lists endpoints, rate-limits per client and never forwards upstream error bodies

## Tech Stack

- **Framework:** Vue 3 (`<script setup>`) + TypeScript
- **Build:** Vite 8
- **State:** Pinia
- **Routing:** Vue Router 4
- **Styling:** Tailwind CSS v4 with a project-owned `@theme` palette
- **HTTP:** Axios
- **API:** Spoonacular, via a serverless proxy (deployable to Vercel)
- **Tests / checks:** Vitest, ESLint, axe-core + Playwright probes

## Design System — "Market Paper"

The whole app is painted from one palette defined in [`src/style.css`](src/style.css) under `@theme`. No component uses a stock Tailwind colour: there is no `stone-*`, `amber-*`, `rose-*` or `emerald-*` class anywhere in `src/`.

The idea is a greengrocer's paper bag on a Saturday stall — warm paper grounds, ink-brown type, copper for anything primary, glazed teal for "you already have this", crimson for "you are still missing this".

### Tokens

| Token | Hex | Role |
| --- | --- | --- |
| `paper` | `#faf4e8` | page background |
| `card` | `#fffdf6` | cards, sheets, inputs |
| `sunken` | `#f1e7d4` | wells, skeleton fills, inset rows |
| `line` | `#e2d6bf` | decorative hairline only |
| `line-soft` | `#ece2cd` | quieter hairline |
| `line-strong` | `#8b7c66` | borders that must be perceivable |
| `ink` | `#241e17` | primary text |
| `ink-muted` | `#5b5245` | secondary text |
| `ink-subtle` | `#6b5f51` | tertiary text |
| `accent` | `#8a4a13` | primary actions, links, selection |
| `accent-strong` | `#6f3a0d` | hover / emphasis |
| `accent-deep` | `#47260b` | ink on copper-tinted fills |
| `accent-soft` | `#f4e4cd` | selected chip fill |
| `accent-soft-strong` | `#ecd3b0` | hovered chip fill |
| `glaze` | `#1f5d57` | "you have this" |
| `glaze-strong` | `#174842` | hover on glaze |
| `glaze-deep` | `#0e2f2b` | ink on glaze fills |
| `glaze-soft` | `#d9ece8` | "have" chip fill |
| `alert` | `#a01f31` | "missing", destructive, errors |
| `alert-strong` | `#82152a` | hover on alert |
| `alert-deep` | `#5c0e1d` | ink on alert fills |
| `alert-soft` | `#f8dcdc` | "missing" chip fill, error panel |
| `scrim` | `#241e17` | the only translucent colour; used over photographs |

### Measured contrast

Ratios are WCAG 2.1 relative-luminance values, computed against every ground the colour actually sits on.

| Foreground | on `paper` | on `card` | on `sunken` |
| --- | --- | --- | --- |
| `ink` | 15.06 | 16.21 | 13.45 |
| `ink-muted` | 7.00 | 7.54 | 6.25 |
| `ink-subtle` | 5.67 | 6.10 | 5.06 |
| `line-strong` | 3.71 | 3.99 | 3.31 |
| `accent` | 6.25 | 6.72 | 5.58 |
| `accent-strong` | 8.38 | 9.02 | 7.49 |
| `glaze` | 6.94 | 7.47 | 6.20 |
| `glaze-strong` | 9.39 | 10.10 | 8.38 |
| `alert` | 7.01 | 7.54 | 6.26 |
| `alert-strong` | 9.17 | 9.87 | 8.19 |

| Pairing | Ratio |
| --- | --- |
| `card` on `accent` (primary button) | 6.84 |
| `card` on `accent-strong` | 9.18 |
| `card` on `glaze` (secondary button) | 7.60 |
| `card` on `glaze-strong` | 10.28 |
| `card` on `alert` (danger button) | 7.68 |
| `card` on `alert-strong` | 10.05 |
| `accent` on `accent-soft` | 5.48 |
| `accent-deep` on `accent-soft` | 10.86 |
| `accent-deep` on `accent-soft-strong` | 9.36 |
| `glaze` on `glaze-soft` | 6.20 |
| `glaze-deep` on `glaze-soft` | 11.72 |
| `alert` on `alert-soft` | 5.95 |
| `alert-deep` on `alert-soft` | 10.59 |
| `glaze-soft` on `glaze-deep` (match badge, 90 % over image) | ≥ 8.4 |

Rules that follow from the table:

- every ink clears **4.5:1** on every ground it can sit on — `ink-subtle` on `sunken` (5.06) is the tightest case
- every interactive boundary clears **3:1** — `line-strong` on `sunken` (3.31) is the tightest case
- `line` and `line-soft` are **decorative hairlines only** (1.41:1); they never carry state, and every panel that needs a perceivable edge uses `line-strong`
- soft fills pair with their `-deep` ink, never with the mid hue
- state is never colour-only: "have"/"missing" chips sit beside the explicit `N available` / `N missing` footer, and the error panels say "unavailable" in words

The palette is single-mode (light). There is no `dark:` utility in the codebase, so there is no half-implemented dark theme to mislead anyone.

## Getting Started

```bash
# install dependencies
npm install

# set your Spoonacular API key (server-side only)
cp .env.example .env.local
# then edit .env.local and set SPOONACULAR_API_KEY

# start the dev server
npm run dev

# type-check and build for production
npm run build

# preview the production build
npm run preview
```

`.env.example` covers the two variables this project reads: `SPOONACULAR_API_KEY` (required) and `PROXY_API_TOKEN` (optional shared secret for the proxy). No `VITE_`-prefixed variables are used, because those are inlined into the client bundle.

## Verification

```bash
npm run lint            # ESLint 10 + typescript-eslint + eslint-plugin-vue
npm run test            # Vitest: match math, the Pinia store and the constants
npm run test:coverage   # same, with a v8 coverage gate (80 % lines/functions/statements/branches)
npm run build           # vue-tsc -b + vite build

# browser-driven probes (need a Chromium; see below)
PLAYWRIGHT_BROWSERS_PATH=/path/to/browsers npm run verify:axe
PLAYWRIGHT_BROWSERS_PATH=/path/to/browsers npm run verify:flows
PLAYWRIGHT_BROWSERS_PATH=/path/to/browsers npm run verify:proxy
```

The Playwright probes resolve an explicit `executablePath` from `PLAYWRIGHT_BROWSERS_PATH`, run headless with `--no-sandbox`, serve the production `dist/` over a temporary localhost port and keep every artifact in `/tmp`.

What they check:

- `verify:axe` — axe-core 4.14 with the `wcag2a, wcag2aa, wcag21a, wcag21aa, best-practice` tag set over six UI states (empty pantry, chips, results, honest error, recipe detail, detail error) at **390×844 and 1440×900**, plus navigation timing, a click→results measurement, an rAF frame-rate sample and bundle sizes
- `verify:flows` — 70 assertions: match-math fixtures, pantry/filter boundaries, bookmark persistence across reloads, the forced-API-failure honesty matrix, and a 7-viewport shell matrix (320 → 1920) asserting no overflow, one `h1`, a favicon, named targets, ≥ 24 px targets and zero console errors
- `verify:proxy` — the proxy's allow-list, method and rate-limit behaviour

## Project Structure

```
api/          # serverless proxy function (+ its request/response types)
scripts/      # browser-driven axe/perf, flow and proxy probes
tests/        # Vitest unit tests
src/
  components/ # atoms, molecules, organisms UI components
  features/   # feature-scoped modules (ingredients, recipes incl. their API + utils)
  layouts/    # app layout shells
  pages/      # routed page views
  router/     # Vue Router configuration
  services/   # shared API client
  stores/     # Pinia stores
  types/      # TypeScript models
  utils/      # shared constants and helpers
```

## License

MIT — see [LICENSE](LICENSE).