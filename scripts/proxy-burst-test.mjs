#!/usr/bin/env node
/**
 * SEC-001 burst test for api/proxy.ts — logic-level, zero network.
 *
 * Drives the serverless handler directly with mock req/res objects and
 * asserts the proxy-hardening contract:
 *   1. method/param guards   -> 405 / 400
 *   2. endpoint allowlist    -> non-allowlisted 403; app endpoints pass
 *   3. optional auth         -> PROXY_API_TOKEN set: missing/wrong token 401
 *   4. burst rate limiting   -> request #11+ inside the window 429 + Retry-After
 *
 * The harness runs keyless (SPOONACULAR_API_KEY unset), so allow-listed
 * requests stop at the key guard (500) and never reach the network. The rate
 * limiter runs before that guard, so burst behavior is fully observable.
 *
 * Run: node scripts/proxy-burst-test.mjs   (Node >= 23.6: native TS stripping)
 */
import assert from 'node:assert/strict';

const { default: handler } = await import('../api/proxy.ts');

function makeRes() {
  return {
    statusCode: 0,
    headers: {},
    body: undefined,
    setHeader(name, value) {
      this.headers[name] = value;
      return this;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

function makeReq({ ip, endpoint, token, method = 'GET' }) {
  const headers = { 'x-forwarded-for': ip };
  if (token !== undefined) headers['x-proxy-token'] = token;
  return {
    method,
    query: endpoint === undefined ? {} : { endpoint },
    headers,
    socket: { remoteAddress: '127.0.0.1' },
  };
}

async function call(opts) {
  const res = makeRes();
  await handler(makeReq(opts), res);
  return res;
}

// ---- 1. method / param guards -------------------------------------------
assert.equal((await call({ ip: '10.0.0.1', endpoint: 'recipes/findByIngredients', method: 'POST' })).statusCode, 405);
assert.equal((await call({ ip: '10.0.0.1' })).statusCode, 400);

// ---- 2. endpoint allowlist ----------------------------------------------
// Non-allowlisted (and path-injection) endpoints are refused outright.
assert.equal((await call({ ip: '10.0.0.1', endpoint: 'recipes/extract' })).statusCode, 403);
assert.equal((await call({ ip: '10.0.0.1', endpoint: 'food/ingredients/search' })).statusCode, 403);
assert.equal((await call({ ip: '10.0.0.1', endpoint: 'recipes/findByIngredients/../users/connect' })).statusCode, 403);
assert.equal((await call({ ip: '10.0.0.1', endpoint: 'recipes/abc/information' })).statusCode, 403);
// The two endpoints the app uses pass the allowlist (500 = keyless guard, not 403/429).
assert.equal((await call({ ip: '10.0.0.1', endpoint: 'recipes/findByIngredients' })).statusCode, 500);
assert.equal((await call({ ip: '10.0.0.1', endpoint: 'recipes/716429/information' })).statusCode, 500);

// ---- 3. optional shared-secret auth -------------------------------------
process.env.PROXY_API_TOKEN = 'burst-test-token';
assert.equal((await call({ ip: '10.0.0.3', endpoint: 'recipes/findByIngredients' })).statusCode, 401);
assert.equal((await call({ ip: '10.0.0.3', endpoint: 'recipes/findByIngredients', token: 'wrong' })).statusCode, 401);
assert.equal((await call({ ip: '10.0.0.3', endpoint: 'recipes/findByIngredients', token: 'burst-test-token' })).statusCode, 500);
delete process.env.PROXY_API_TOKEN;

// ---- 4. burst rate limiting ---------------------------------------------
const burst = [];
for (let i = 0; i < 13; i++) {
  burst.push(await call({ ip: '10.0.0.2', endpoint: 'recipes/findByIngredients' }));
}
for (let i = 0; i < 10; i++) {
  assert.equal(burst[i].statusCode, 500, `request ${i + 1}/13 must pass the rate limiter`);
}
for (let i = 10; i < 13; i++) {
  assert.equal(burst[i].statusCode, 429, `request ${i + 1}/13 must be rate limited`);
}
assert.ok(burst[10].headers['Retry-After'], '429 must carry Retry-After');
// The limited client stays limited inside the window; other clients are unaffected.
assert.equal((await call({ ip: '10.0.0.2', endpoint: 'recipes/findByIngredients' })).statusCode, 429);
assert.equal((await call({ ip: '10.0.0.9', endpoint: 'recipes/findByIngredients' })).statusCode, 500);

console.log('proxy burst test: PASS (guards, allowlist, auth, burst 429 — 20 assertions, 0 network calls)');
