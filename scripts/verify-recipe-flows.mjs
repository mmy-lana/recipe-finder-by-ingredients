#!/usr/bin/env node
/**
 * BATCH-04 verification closure harness — recipe-finder-by-ingredients (CozyPantry).
 *
 * Runs the checks that were blocked/unverified in .full-review.md §14:
 *   A. Match-math fixture run  — queried ingredients vs rendered results (BUG-001 post-fix).
 *   B. Filter boundaries       — input/selection/state-transition boundary conditions.
 *   C. Favorites persistence   — bookmark round-trip across reloads (localStorage).
 *   D. Matrix re-run           — forced-API-failure honest-state matrix + 7-viewport shell matrix.
 *
 * Playwright acceptance contract: explicit executablePath + --no-sandbox, browsers under
 * /tmp/pw-browsers (PLAYWRIGHT_BROWSERS_PATH), everything temporary in /tmp.
 *
 * Usage:  PLAYWRIGHT_BROWSERS_PATH=/tmp/pw-browsers node scripts/verify-recipe-flows.mjs
 * Exit:   0 = all checks green, 1 = at least one failure.
 */
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(PROJECT_ROOT, 'dist');
const BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || '/tmp/pw-browsers';

/* ------------------------------------------------------------------ */
/* Result bookkeeping                                                  */
/* ------------------------------------------------------------------ */
const results = [];
let currentGroup = '';
const group = (name) => {
  currentGroup = name;
  console.log(`\n== ${name} ==`);
};
const ok = (name) => {
  results.push({ group: currentGroup, name, pass: true });
  console.log(`  PASS  ${name}`);
};
const fail = (name, detail) => {
  results.push({ group: currentGroup, name, pass: false, detail });
  console.log(`  FAIL  ${name}${detail ? ` — ${detail}` : ''}`);
};
const check = (name, cond, detail) => (cond ? ok(name) : fail(name, detail));

/* ------------------------------------------------------------------ */
/* Chromium resolution (explicit executablePath)                        */
/* ------------------------------------------------------------------ */
function findChromiumExecutable(root) {
  const candidates = [];
  const walk = (dir, depth) => {
    if (depth > 6) return;
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p, depth + 1);
      else if (
        e.name === 'chrome' ||
        e.name === 'headless_shell' ||
        e.name === 'Google Chrome for Testing' ||
        e.name === 'Chromium'
      ) {
        candidates.push(p);
      }
    }
  };
  walk(root, 0);
  // Prefer the full chromium build over the headless shell.
  const full = candidates.find((p) => !p.includes('headless_shell'));
  return full || candidates[0];
}

/* ------------------------------------------------------------------ */
/* Static SPA server for dist/ (production build, SPA fallback)         */
/* ------------------------------------------------------------------ */
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
};

function startServer() {
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    let filePath = path.join(DIST_DIR, urlPath);
    if (!filePath.startsWith(DIST_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(DIST_DIR, 'index.html'); // SPA fallback
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    fs.createReadStream(filePath).pipe(res);
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

/* ------------------------------------------------------------------ */
/* API fixtures — SYNTHETIC Spoonacular-shaped data (original content;  */
/* LIC-002: no reproduced Spoonacular records or CDN images).          */
/* ------------------------------------------------------------------ */
const QUERIED = ['chicken', 'rice', 'garlic'];

const ing = (id, name) => ({
  id,
  name,
  amount: 1,
  unit: 'item',
  unitLong: 'item',
  unitShort: 'item',
  aisle: 'test',
  original: name,
  originalName: name,
  meta: [],
  image: '',
});

// Fixture invariant (queried ingredients vs results): every "used" ingredient is in
// the queried set and every "missed" ingredient is outside it, so all expected match
// math below is derivable from QUERIED without trusting the app's own arithmetic.
const FIXTURE_RECIPES = [
  {
    // used 2 (chicken, rice) / missed 1 (soy sauce)  -> 67% Match
    id: 900001,
    title: 'Test Chicken Rice Bowl',
    image: '',
    imageType: 'jpg',
    usedIngredientCount: 2,
    missedIngredientCount: 1,
    usedIngredients: [ing(1, 'chicken'), ing(2, 'rice')],
    missedIngredients: [ing(3, 'soy sauce')],
    unusedIngredients: [],
    likes: 0,
  },
  {
    // used 3 (chicken, rice, garlic) / missed 1 (butter) -> 75% Match
    id: 900002,
    title: 'Test Garlic Chicken Risotto',
    image: '',
    imageType: 'jpg',
    usedIngredientCount: 3,
    missedIngredientCount: 1,
    usedIngredients: [ing(1, 'chicken'), ing(2, 'rice'), ing(4, 'garlic')],
    missedIngredients: [ing(5, 'butter')],
    unusedIngredients: [],
    likes: 0,
  },
  {
    // used 1 (rice) / missed 0 -> 100% Match (0-missed boundary)
    id: 900003,
    title: 'Test Steamed Rice',
    image: '',
    imageType: 'jpg',
    usedIngredientCount: 1,
    missedIngredientCount: 0,
    usedIngredients: [ing(2, 'rice')],
    missedIngredients: [],
    unusedIngredients: [],
    likes: 0,
  },
  {
    // used 0 / missed 0 -> badge must be HIDDEN (total <= 0 honesty boundary)
    id: 900004,
    title: 'Test Mystery Stew',
    image: '',
    imageType: 'jpg',
    usedIngredientCount: 0,
    missedIngredientCount: 0,
    usedIngredients: [],
    missedIngredients: [],
    unusedIngredients: [],
    likes: 0,
  },
];

const FIXTURE_DETAIL = {
  ...FIXTURE_RECIPES[0],
  extendedIngredients: [ing(1, 'chicken'), ing(2, 'rice'), ing(3, 'soy sauce')],
  summary: 'Synthetic verification fixture.',
  cuisines: [],
  dishTypes: [],
  diets: [],
  occasions: [],
  instructions: 'Synthetic fixture step.',
  analyzedInstructions: [{ name: '', steps: [{ number: 1, step: 'Synthetic fixture step.', ingredients: [], equipment: [] }] }],
  healthScore: 42,
  spoonacularScore: 42,
  pricePerServing: 1.23,
  cheap: true,
  veryPopular: false,
  sustainable: false,
  lowFodmap: false,
  weightWatcherSmartPoints: 4,
  gaps: 'no',
  aggregateLikes: 3,
};

/* ------------------------------------------------------------------ */
/* Page + API stub plumbing                                            */
/* ------------------------------------------------------------------ */
const api = {
  mode: 'fixture', // 'fixture' | 'empty' | 'fail'
  requests: [], // { endpoint, params }
  failures: [], // forced-failure flavors exercised
};

async function attachApiStub(page) {
  await page.route('**/api/proxy*', async (route) => {
    const url = new URL(route.request().url(), 'http://localhost');
    const params = Object.fromEntries(url.searchParams.entries());
    const endpoint = params.endpoint || url.pathname.replace(/^\/api\/proxy\/?/, '');
    api.requests.push({ endpoint, params });
    if (api.mode === 'fail') {
      return route.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"forced failure"}' });
    }
    if (endpoint === 'recipes/findByIngredients') {
      const body = api.mode === 'empty' ? [] : FIXTURE_RECIPES;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    }
    if (/^recipes\/\d+\/information$/.test(endpoint)) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(FIXTURE_DETAIL) });
    }
    return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
  });
}

function collectConsoleErrors(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(String(err)));
  return errors;
}

async function addIngredient(page, name) {
  const input = page.locator('input[type="text"], input:not([type])').first();
  await input.fill(name);
  await input.press('Enter');
}

async function clickFind(page) {
  await page.getByRole('button', { name: 'Find Matching Recipes' }).click();
}

/* ------------------------------------------------------------------ */
/* A. Match-math fixture run: queried ingredients vs results           */
/* ------------------------------------------------------------------ */
async function verifyMatchMath(page, base) {
  group('A. Match-math fixture run (queried vs results)');
  api.mode = 'fixture';
  api.requests = [];
  await page.goto(base);
  for (const name of QUERIED) await addIngredient(page, name);
  await clickFind(page);
  await page.waitForSelector('h3'); // cards rendered

  const findReq = api.requests.find((r) => r.endpoint === 'recipes/findByIngredients');
  check('request carries the queried ingredient set', findReq && findReq.params.ingredients === QUERIED.join(','), JSON.stringify(findReq?.params));
  check('request honors the result cap (number=12)', findReq && findReq.params.number === '12', `number=${findReq?.params.number}`);
  check('exactly 4 fixture cards rendered', (await page.locator('h3.line-clamp-2').count()) === 4);

  for (const recipe of FIXTURE_RECIPES) {
    const card = page.locator('a', { has: page.locator('h3', { hasText: recipe.title }) }).first();
    const total = recipe.usedIngredientCount + recipe.missedIngredientCount;
    const expectedPct = total > 0 ? Math.round((recipe.usedIngredientCount / total) * 100) : null;

    // Badge honesty: present iff counts are real and total > 0; value == derived math.
    // (Stable hook: the badge is the single element carrying data-testid="match-badge".)
    const badge = card.locator('[data-testid="match-badge"]').first();
    const badgeCount = await card.locator('[data-testid="match-badge"]').count();
    if (expectedPct === null) {
      check(`"${recipe.title}": badge hidden when counts are empty (no invented math)`, badgeCount === 0);
    } else {
      const badgeText = badgeCount === 1 ? (await badge.innerText()).trim() : `badges=${badgeCount}`;
      check(`"${recipe.title}": badge equals used/(used+missed) = ${expectedPct}%`, badgeCount === 1 && badgeText === `${expectedPct}% Match`, badgeText);
    }

    // Footer counts must equal the fixture's real counts (never inflated).
    const footerText = (await card.innerText()).replace(/\s+/g, ' ');
    check(`"${recipe.title}": footer shows ${recipe.usedIngredientCount} available / ${recipe.missedIngredientCount} missing`, footerText.includes(`${recipe.usedIngredientCount} available`) && footerText.includes(`${recipe.missedIngredientCount} missing`), footerText.slice(0, 120));

    // Queried-vs-results truth: "available" chips ⊆ queried set; "missing" chips ∩ queried = ∅.
    const usedNames = recipe.usedIngredients.map((i) => i.name.toLowerCase());
    const missedNames = recipe.missedIngredients.map((i) => i.name.toLowerCase());
    check(`"${recipe.title}": every available chip belongs to the queried set`, usedNames.every((n) => QUERIED.includes(n)));
    check(`"${recipe.title}": no missing chip is claimed as available`, missedNames.every((n) => !QUERIED.includes(n)));
    for (const n of [...usedNames, ...missedNames]) {
      const tagText = (await card.locator('[data-testid="ingredient-chip"]', { hasText: new RegExp(`^${n}$`, 'i') }).count()) > 0;
      check(`"${recipe.title}": chip '${n}' rendered`, tagText);
    }
  }

  // Zero fabricated match numbers anywhere else on the page:
  // badges appear exactly for cards with real counts (3 of 4), none invented elsewhere.
  const pageText = await page.innerText('body');
  const invented = pageText.match(/\d+% Match/g) || [];
  const expectedBadges = FIXTURE_RECIPES.filter((r) => r.usedIngredientCount + r.missedIngredientCount > 0).length;
  check(`match badges appear exactly for the ${expectedBadges} cards with real counts, none invented`, invented.length === expectedBadges, `found ${invented.length}`);
}

/* ------------------------------------------------------------------ */
/* B. Filter & interaction boundaries                                  */
/* ------------------------------------------------------------------ */
async function verifyFilterBoundaries(page, base) {
  group('B. Filter & interaction boundaries');
  api.mode = 'fixture';

  // B1: empty-pantry boundary — shell shows the empty state and never auto-fetches
  // (the Find button only exists once ingredients are selected; the store also guards).
  api.requests = [];
  await page.goto(base);
  check('empty pantry: "Your Pantry is Empty" state shown', await page.getByText('Your Pantry is Empty').isVisible());
  check('empty pantry: Find action hidden (no dead control)', !(await page.getByRole('button', { name: 'Find Matching Recipes' }).isVisible().catch(() => false)));

  // B2: whitespace-only input is rejected at the boundary.
  await addIngredient(page, '     ');
  check('whitespace-only input adds nothing', (await page.locator('span.capitalize').count()) === 0);
  check('empty/whitespace submissions fire zero API requests', api.requests.length === 0, `requests=${api.requests.length}`);

  // B3: trim + case-insensitive duplicate suppression.
  await addIngredient(page, '  Chicken ');
  await addIngredient(page, 'chicken');
  check('trim + case-insensitive dedupe keeps one chip', (await page.locator('span.capitalize').count()) === 1);
  check('normalized name stored (chicken)', (await page.locator('span.capitalize').first().innerText()).toLowerCase().includes('chicken'));

  // B4: removal boundary — remove the only chip -> back to empty state.
  await page.getByRole('button', { name: /^Remove chicken$/i }).click();
  check('removing the last chip restores the empty state', await page.getByText('Your Pantry is Empty').isVisible());
  check('chip section hidden at zero ingredients', (await page.locator('span.capitalize').count()) === 0);

  // B5: category filter boundaries — first option and last option both accepted.
  const select = page.locator('select').first();
  const options = await select.locator('option').allInnerTexts();
  check('category select exposes first and last categories', options[0]?.trim() === 'Produce' && options[options.length - 1]?.trim() === 'Other', options.join('|'));
  await select.selectOption({ label: 'Produce' });
  await addIngredient(page, 'tomato');
  await select.selectOption({ label: 'Other' });
  await addIngredient(page, 'mystery-root');
  check('both boundary categories coexist (2 chips)', (await page.locator('span.capitalize').count()) === 2);

  // B6: Clear All resets selection AND stale errors.
  await clickFind(page); // populate results first (error must not exist in fixture mode)
  await page.getByRole('button', { name: 'Clear All' }).click();
  check('Clear All empties the selection', (await page.locator('span.capitalize').count()) === 0);
  check('Clear All restores empty state', await page.getByText('Your Pantry is Empty').isVisible());

  // B7: zero-result response renders the honest "No Recipes Match" state (no error, no invented cards).
  api.mode = 'empty';
  api.requests = [];
  await addIngredient(page, 'chicken');
  await clickFind(page);
  await page.waitForSelector('text=No Recipes Match');
  check('zero-result response: explicit "No Recipes Match" state shown', await page.getByText('No Recipes Match').isVisible());
  check('zero-result response: no recipe cards', (await page.locator('h3.line-clamp-2').count()) === 0);
  check('zero-result response: no match badges', (await page.locator('[data-testid="match-badge"]').count()) === 0);
  check('zero-result response: no fabricated error state', !(await page.getByText('Recipe Matching Unavailable').isVisible()));
  api.mode = 'fixture';
}

/* ------------------------------------------------------------------ */
/* C. Favorites persistence round-trip                                 */
/* ------------------------------------------------------------------ */
async function verifyFavoritesPersistence(page, base) {
  group('C. Favorites persistence round-trip');
  api.mode = 'fixture';
  await page.goto(base);
  await addIngredient(page, 'chicken');
  await clickFind(page);
  await page.waitForSelector('h3');

  const savedCount = async () => {
    const m = (await page.innerText('body')).match(/Saved:\s*(\d+)/);
    return m ? m[1] : '?';
  };
  const cardA = () => page.locator('a', { has: page.locator('h3', { hasText: 'Test Chicken Rice Bowl' }) }).first();

  // Bookmark recipe A.
  await cardA().getByRole('button', { name: 'Bookmark recipe' }).click();
  check('bookmark increments the Saved counter', (await savedCount()) === '1');

  const stored = await page.evaluate(() => localStorage.getItem('cozy_recipe_bookmarks'));
  check('bookmark persisted to localStorage', !!stored && JSON.parse(stored).some((r) => r.id === 900001), stored?.slice(0, 60));

  // Round-trip: full page reload -> persisted state restored.
  await page.reload();
  await page.waitForSelector('text=Saved:');
  check('Saved counter survives reload', (await savedCount()) === '1');

  // Re-drive the search after reload -> saved-state styling restored on the card too.
  await addIngredient(page, 'chicken');
  await clickFind(page);
  await page.waitForSelector('h3');
  check('bookmark button reflects saved state after reload', await page.getByRole('button', { name: 'Remove recipe bookmark' }).first().isVisible());

  // In-app navigation round-trip: card -> detail -> back.
  await cardA().locator('h3').click();
  await page.waitForSelector('text=Test Chicken Rice Bowl');
  check('detail route renders the real fixture title', (await page.innerText('body')).includes('Test Chicken Rice Bowl'));
  await page.getByRole('button', { name: 'Back to Pantry' }).click();
  check('Saved counter survives navigation', (await savedCount()) === '1');

  // Un-bookmark -> reload -> gone (full round-trip).
  await page.waitForSelector('h3');
  await cardA().getByRole('button', { name: 'Remove recipe bookmark' }).click();
  check('un-bookmark resets the Saved counter', (await savedCount()) === '0');
  await page.reload();
  await page.waitForSelector('text=Saved:');
  check('un-bookmarked state survives reload', (await savedCount()) === '0');
  const storedAfter = await page.evaluate(() => localStorage.getItem('cozy_recipe_bookmarks'));
  check('localStorage no longer lists the recipe', !storedAfter || JSON.parse(storedAfter).length === 0);
}

/* ------------------------------------------------------------------ */
/* D. Matrix re-run                                                    */
/* ------------------------------------------------------------------ */
async function verifyHonestStateMatrix(page, base) {
  group('D1. Matrix re-run — forced API failure (honest-state matrix)');
  api.mode = 'fail';
  api.failures = [];

  await page.goto(base);
  await addIngredient(page, 'chicken');
  await clickFind(page);
  await page.waitForSelector('text=Recipe Matching Unavailable');
  const homeText = (await page.innerText('body')).replace(/\s+/g, ' ');
  check('forced failure: explicit unavailable state (no silent mock fallback)', homeText.includes('Recipe Matching Unavailable'));
  check('forced failure: honest cause stated (Spoonacular API unreachable)', /Spoonacular/i.test(homeText));
  check('forced failure: zero match badges fabricated', (await page.locator('[data-testid="match-badge"]').count()) === 0);
  check('forced failure: zero substitute recipe cards', (await page.locator('h3.line-clamp-2').count()) === 0);
  check('forced failure: no invented "available/missing" claims', !/\d+ available/.test(homeText));

  // Detail-route failure: honest state, no synthesized ratings/instructions (BUG-002).
  await page.goto(`${base}/recipe/900001`);
  await page.waitForSelector('text=Recipe Details Unavailable');
  const detailText = (await page.innerText('body')).replace(/\s+/g, ' ');
  check('detail forced failure: explicit unavailable state', detailText.includes('Recipe Details Unavailable'));
  check('detail forced failure: states nothing is estimated/substituted', detailText.includes('Nothing here is estimated or substituted'));
  check('detail forced failure: no fabricated instruction section', !detailText.includes('Step-by-Step Instructions'));
  check('detail forced failure: no fabricated ratings rendered', !/♥\s*\d+/.test(detailText));
  api.mode = 'fixture';
}

async function verifyViewportMatrix(page, base) {
  group('D2. Matrix re-run — 7-viewport shell matrix');
  const viewports = [
    [320, 720], [375, 812], [430, 932], [768, 1024],
    [1366, 768], [1440, 900], [1920, 1080],
  ];
  let green = 0;
  for (const [width, height] of viewports) {
    const errors = collectConsoleErrors(page);
    await page.setViewportSize({ width, height });
    await page.goto(base);
    await page.waitForSelector('h1');

    const audit = await page.evaluate(() => {
      const doc = document.documentElement;
      const overflow = doc.scrollWidth - window.innerWidth;
      const h1s = document.querySelectorAll('h1').length;
      const favicon = !!document.querySelector('link[rel~="icon"]');
      const interactive = Array.from(
        document.querySelectorAll('button, select, input, a[href], [role="button"]')
      ).filter((el) => {
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
      });
      const nameOf = (el) =>
        el.getAttribute('aria-label') ||
        el.getAttribute('title') ||
        (el.textContent || '').trim() ||
        el.getAttribute('placeholder') ||
        (el.labels && el.labels.length ? el.labels[0].textContent.trim() : '');
      const unnamed = interactive.filter((el) => !nameOf(el)).map((el) => el.outerHTML.slice(0, 80));
      const small = interactive
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return Math.min(r.width, r.height) < 24;
        })
        .map((el) => `${el.tagName}:${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`);
      return { overflow, h1s, favicon, unnamed, small };
    });

    const vp = `${width}x${height}`;
    const clean =
      audit.overflow <= 0 &&
      audit.h1s === 1 &&
      audit.favicon &&
      audit.unnamed.length === 0 &&
      audit.small.length === 0 &&
      errors.length === 0;
    if (clean) green += 1;
    check(
      `${vp}: no overflow / h1 / favicon / named targets / >=24px targets / zero console errors`,
      clean,
      `overflow=${audit.overflow} h1=${audit.h1s} favicon=${audit.favicon} unnamed=[${audit.unnamed}] small=[${audit.small}] consoleErrors=[${errors.slice(0, 2)}]`
    );
  }
  check(`viewport matrix ${green}/7 green`, green === 7);
}

/* ------------------------------------------------------------------ */
/* Main                                                                */
/* ------------------------------------------------------------------ */
async function main() {
  if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    console.error('dist/index.html not found — run `npm run build` first.');
    process.exit(1);
  }
  const executablePath = findChromiumExecutable(BROWSERS_PATH);
  if (!executablePath) {
    console.error(`No chromium executable found under ${BROWSERS_PATH} — run \`npx playwright install chromium\` with PLAYWRIGHT_BROWSERS_PATH set.`);
    process.exit(1);
  }
  console.log(`chromium: ${executablePath}`);

  const { server, port } = await startServer();
  const base = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage();
    await attachApiStub(page);
    await verifyMatchMath(page, base);
    await verifyFilterBoundaries(page, base);
    await verifyFavoritesPersistence(page, base);
    await verifyHonestStateMatrix(page, base);
    await verifyViewportMatrix(page, base);
  } finally {
    await browser.close();
    server.close();
  }

  const passed = results.filter((r) => r.pass).length;
  const failed = results.length - passed;
  console.log(`\n=== SUMMARY: ${passed} passed, ${failed} failed (${results.length} checks) ===`);
  if (failed > 0) {
    for (const r of results.filter((r) => !r.pass)) console.log(`  FAILED  [${r.group}] ${r.name}${r.detail ? ` — ${r.detail}` : ''}`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Harness crashed:', err);
  process.exit(1);
});
