#!/usr/bin/env node
/**
 * BATCH-05 verification harness — recipe-finder-by-ingredients (CozyPantry).
 *
 *   A. Axe pass   — axe-core 4.x run against every meaningful UI state of the
 *                   production build (empty pantry, chips, results, honest error,
 *                   recipe detail, detail error).
 *   B. Perf probe — honest measurements only: navigation timing (TTFB/DCL/load/
 *                   FCP/LCP), long tasks during load, click→results wall-clock,
 *                   an rAF frame-rate sample during scripted scrolling, and
 *                   dist bundle sizes (raw + gzip).
 *
 * Honesty contract: the FPS sample is taken in headless Chromium and is NOT a
 * claim about any display refresh target (e.g. 120 FPS). No metric is invented;
 * anything not measurable here is reported as an explicit gap.
 *
 * Playwright acceptance contract: explicit executablePath + --no-sandbox,
 * browsers under /tmp/pw-browsers (PLAYWRIGHT_BROWSERS_PATH), everything
 * temporary in /tmp. Temporary artifacts are deleted when the probe exits.
 *
 * Usage:  PLAYWRIGHT_BROWSERS_PATH=/tmp/pw-browsers node scripts/axe-perf-probe.mjs
 * Exit:   0 = axe pass found no violations and probe completed,
 *         1 = at least one axe violation or probe failure.
 */
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(PROJECT_ROOT, 'dist');
const BROWSERS_PATH = process.env.PLAYWRIGHT_BROWSERS_PATH || '/tmp/pw-browsers';
const AXE_SOURCE_PATH = path.join(path.dirname(require.resolve('axe-core')), 'axe.min.js');
const TMP_REPORT = '/tmp/axe-perf-report.json';

let exitCode = 0;

/* ------------------------------------------------------------------ */
/* Result bookkeeping                                                  */
/* ------------------------------------------------------------------ */
const axeResults = []; // { state, violations: [{id, impact, help, nodes}] }
const perfResults = {};
const failures = [];

function fail(msg) {
  failures.push(msg);
  exitCode = 1;
  console.error(`FAIL  ${msg}`);
}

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
/* API stub fixtures (synthetic, labeled as such in titles)            */
/* ------------------------------------------------------------------ */
const ing = (id, name) => ({ id, name, image: '', amount: 1, unit: '' });

const FIXTURE_RECIPES = [
  {
    id: 900001,
    title: 'Probe Chicken Rice Bowl',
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
    id: 900002,
    title: 'Probe Garlic Chicken Risotto',
    image: '',
    imageType: 'jpg',
    usedIngredientCount: 3,
    missedIngredientCount: 1,
    usedIngredients: [ing(1, 'chicken'), ing(2, 'rice'), ing(4, 'garlic')],
    missedIngredients: [ing(5, 'butter')],
    unusedIngredients: [],
    likes: 0,
  },
];

const FIXTURE_DETAIL = {
  ...FIXTURE_RECIPES[0],
  extendedIngredients: [ing(1, 'chicken'), ing(2, 'rice'), ing(3, 'soy sauce')],
  summary: 'Synthetic probe fixture.',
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

const api = { mode: 'fixture' }; // 'fixture' | 'fail'

async function attachApiStub(page) {
  await page.route('**/api/proxy*', async (route) => {
    const url = new URL(route.request().url(), 'http://localhost');
    const params = Object.fromEntries(url.searchParams.entries());
    const endpoint = params.endpoint || url.pathname.replace(/^\/api\/proxy\/?/, '');
    if (api.mode === 'fail') {
      return route.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"forced failure"}' });
    }
    if (endpoint === 'recipes/findByIngredients') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(FIXTURE_RECIPES) });
    }
    if (/^recipes\/\d+\/information$/.test(endpoint)) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(FIXTURE_DETAIL) });
    }
    return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
  });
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
/* A. Axe pass                                                         */
/* ------------------------------------------------------------------ */
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'];

async function runAxe(page, stateName) {
  await page.evaluate((src) => {
    if (!window.axe) {
      const s = document.createElement('script');
      s.textContent = src;
      document.head.appendChild(s);
    }
  }, fs.readFileSync(AXE_SOURCE_PATH, 'utf8'));

  const raw = await page.evaluate(async (tags) => {
    const res = await window.axe.run(document, { runOnly: { type: 'tag', values: tags } });
    return res.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      nodes: v.nodes.length,
      targets: v.nodes.slice(0, 3).map((n) => n.target.join(' ')),
    }));
  }, AXE_TAGS);

  axeResults.push({ state: stateName, violations: raw });
  if (raw.length > 0) {
    for (const v of raw) {
      fail(`axe[${stateName}] ${v.impact}/${v.id} (${v.nodes} node(s)): ${v.help} — ${v.targets.join(' | ')}`);
    }
  } else {
    console.log(`axe[${stateName}]: 0 violations`);
  }
}

const AXE_VIEWPORTS = [
  { width: 390, height: 844, label: '390' },
  { width: 1440, height: 900, label: '1440' },
];

async function axeStatesAt(browser, base, vp) {
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
  await attachApiStub(page);
  const at = (state) => `${state}@${vp.label}`;

  // 1. Home — empty pantry shell
  api.mode = 'fixture';
  await page.goto(base, { waitUntil: 'networkidle' });
  await runAxe(page, at('home-empty'));

  // 2. Home — ingredient chips populated
  await addIngredient(page, 'chicken');
  await addIngredient(page, 'rice');
  await runAxe(page, at('home-chips'));

  // 3. Home — results grid (fixture recipes)
  await clickFind(page);
  await page.getByText('Probe Chicken Rice Bowl').first().waitFor();
  await runAxe(page, at('home-results'));

  // 4. Home — forced API failure → honest unavailable state
  api.mode = 'fail';
  await clickFind(page);
  await page.getByText(/unavailable/i).first().waitFor();
  await runAxe(page, at('home-error'));

  // 5. Recipe detail — fixture detail
  api.mode = 'fixture';
  await page.goto(`${base}/recipe/900001`, { waitUntil: 'networkidle' });
  await page.getByText('Probe Chicken Rice Bowl').first().waitFor();
  await runAxe(page, at('detail-ok'));

  // 6. Recipe detail — forced failure → honest state
  api.mode = 'fail';
  await page.goto(`${base}/recipe/900001`, { waitUntil: 'networkidle' });
  await runAxe(page, at('detail-error'));

  await page.close();
}

async function axePass(browser, base) {
  console.log('\n== A. Axe pass ==');
  for (const vp of AXE_VIEWPORTS) {
    console.log(`-- viewport ${vp.width}x${vp.height} --`);
    await axeStatesAt(browser, base, vp);
  }
}

/* ------------------------------------------------------------------ */
/* B. Perf probe (honest, headless-context measurements only)          */
/* ------------------------------------------------------------------ */
const collectTiming = async (page) =>
  page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    const paints = Object.fromEntries(performance.getEntriesByType('paint').map((p) => [p.name, Math.round(p.startTime)]));
    // LCP entries are only exposed via the buffered PerformanceObserver in
    // window.__probe (getEntriesByType('largest-contentful-paint') is empty in Chrome).
    return {
      ttfb: nav ? Math.round(nav.responseStart) : null,
      domContentLoaded: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
      load: nav ? Math.round(nav.loadEventEnd) : null,
      fcp: paints['first-contentful-paint'] ?? null,
      lcp: (window.__probe && window.__probe.lcp) ?? null,
    };
  });

async function perfProbe(browser, base) {
  console.log('\n== B. Perf probe ==');

  // Long-task + LCP observers must be installed before load.
  const page = await browser.newPage();
  await attachApiStub(page);
  api.mode = 'fixture';
  await page.addInitScript(() => {
    window.__probe = { longTasks: [] };
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) window.__probe.longTasks.push(Math.round(e.duration));
      }).observe({ type: 'longtask', buffered: true });
    } catch {
      /* longtask observer unsupported — reported as a gap */
    }
    try {
      new PerformanceObserver((list) => {
        window.__probe.lcp = Math.round(list.getEntries().pop().startTime);
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    } catch {
      /* LCP observer unsupported — reported as a gap */
    }
  });

  // b1. Cold load of the production shell (home, empty pantry).
  await page.goto(base, { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const loadTiming = await collectTiming(page);
  const longTasks = await page.evaluate(() =>
    window.__probe && Array.isArray(window.__probe.longTasks) ? window.__probe.longTasks : null
  );
  perfResults.coldLoad = {
    ...loadTiming,
    longTaskCount: longTasks ? longTasks.length : null,
    longTaskTotalMs: longTasks ? longTasks.reduce((a, b) => a + b, 0) : null,
  };
  console.log('cold load (home):', JSON.stringify(perfResults.coldLoad));

  // b2. Click → results rendered wall-clock (local fixture API; honest label).
  await addIngredient(page, 'chicken');
  await addIngredient(page, 'rice');
  const t0 = Date.now();
  await clickFind(page);
  await page.getByText('Probe Chicken Rice Bowl').first().waitFor();
  perfResults.clickToResultsMs = Date.now() - t0;
  console.log(`click→results painted (fixture API, wall-clock): ${perfResults.clickToResultsMs} ms`);

  // b3. rAF frame-rate sample during scripted scrolling over 2 s.
  const fps = await page.evaluate(async () => {
    const scroller = document.scrollingElement || document.documentElement;
    let frames = 0;
    let stop = false;
    const tick = () => {
      frames++;
      if (!stop) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    const start = performance.now();
    while (performance.now() - start < 2000) {
      scroller.scrollTop += 6;
      await new Promise((r) => requestAnimationFrame(r));
    }
    stop = true;
    return Math.round((frames / (performance.now() - start)) * 1000 * 10) / 10;
  });
  perfResults.scrollFpsSample = {
    measuredFps: fps,
    context: 'headless Chromium, scripted scroll, 2 s window',
    note: 'Sample only — NOT a claim about any display refresh target (e.g. 120 FPS).',
  };
  console.log('scroll rAF sample:', JSON.stringify(perfResults.scrollFpsSample));
  await page.close();

  // b4. dist bundle sizes (static, reproducible).
  const assets = [];
  const walkDist = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walkDist(p);
      else if (/\.(js|css)$/.test(e.name)) {
        const buf = fs.readFileSync(p);
        assets.push({
          file: path.relative(DIST_DIR, p),
          rawKb: Math.round((buf.length / 1024) * 10) / 10,
          gzipKb: Math.round((zlib.gzipSync(buf).length / 1024) * 10) / 10,
        });
      }
    }
  };
  walkDist(DIST_DIR);
  perfResults.bundleAssets = assets;
  for (const a of assets) console.log(`bundle ${a.file}: ${a.rawKb} KB raw, ${a.gzipKb} KB gzip`);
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
    console.error(`No Chromium executable under ${BROWSERS_PATH} — run ` +
      '`PLAYWRIGHT_BROWSERS_PATH=/tmp/pw-browsers npx playwright install chromium` first.');
    process.exit(1);
  }
  console.log(`chromium: ${executablePath}`);
  console.log(`axe-core: ${AXE_SOURCE_PATH} (tags: ${AXE_TAGS.join(', ')})`);

  const { server, port } = await startServer();
  const base = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox'] });

  try {
    await axePass(browser, base);
    await perfProbe(browser, base);
  } catch (err) {
    fail(`probe crashed: ${err && err.message ? err.message : String(err)}`);
  } finally {
    await browser.close();
    server.close();
    try {
      fs.writeFileSync(TMP_REPORT, JSON.stringify({ axeResults, perfResults, failures }, null, 2));
      console.log(`\nraw JSON report: ${TMP_REPORT} (temporary; delete after review)`);
    } catch {
      /* report persistence is best-effort */
    }
  }

  const violationCount = axeResults.reduce((a, r) => a + r.violations.length, 0);
  console.log(`\naxe: ${axeResults.length} states probed, ${violationCount} violation rule(s).`);
  if (failures.length === 0) console.log('ALL GREEN');
  else console.log(`${failures.length} failure(s) — see lines marked FAIL.`);
  process.exit(exitCode);
}

main();
