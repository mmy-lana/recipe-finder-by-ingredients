import axios from 'axios';
import type { HeaderValue, ProxyRequest, ProxyResponse } from './types.ts';

/**
 * Hardened Spoonacular relay (SEC-001).
 *
 * This handler attaches the server-side SPOONACULAR_API_KEY, so it must not
 * behave as an open proxy:
 * - endpoint allowlist: only the two endpoints the app actually calls
 * - optional shared-secret auth when PROXY_API_TOKEN is configured
 * - per-client rate limiting (sliding window; per serverless instance)
 * - upstream error bodies are never forwarded (they leak API/account detail)
 */

// Only the endpoints used by src/features/recipes/api/spoonacular.ts.
const ALLOWED_ENDPOINTS: readonly RegExp[] = [
  /^recipes\/findByIngredients$/,
  /^recipes\/[1-9][0-9]*\/information$/,
];

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 10;
const MAX_TRACKED_CLIENTS = 1_000;
const UPSTREAM_TIMEOUT_MS = 10_000;

// Sliding-window request log keyed by client identity.
const requestWindows = new Map<string, number[]>();

function firstHeader(value: HeaderValue): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw?.split(',')[0]?.trim() || undefined;
}

function isAllowedEndpoint(endpoint: string): boolean {
  return ALLOWED_ENDPOINTS.some((pattern) => pattern.test(endpoint));
}

function isAuthorized(req: ProxyRequest): boolean {
  const token = process.env.PROXY_API_TOKEN;
  if (!token) return true; // auth is enforced once a token is configured
  return firstHeader(req.headers['x-proxy-token']) === token;
}

function clientKeyOf(req: ProxyRequest): string {
  return firstHeader(req.headers['x-forwarded-for']) ?? req.socket?.remoteAddress ?? 'unknown';
}

function isRateLimited(clientKey: string): boolean {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;

  // Bound memory: drop clients whose window has fully expired.
  if (requestWindows.size > MAX_TRACKED_CLIENTS) {
    for (const [key, hits] of requestWindows) {
      if (hits.every((time) => time <= windowStart)) requestWindows.delete(key);
    }
  }

  const hits = (requestWindows.get(clientKey) ?? []).filter((time) => time > windowStart);
  const limited = hits.length >= RATE_LIMIT_MAX_REQUESTS;
  if (!limited) hits.push(now);
  requestWindows.set(clientKey, hits);
  return limited;
}

export default async function handler(req: ProxyRequest, res: ProxyResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { endpoint, ...queryParams } = req.query;

  if (!endpoint || typeof endpoint !== 'string') {
    return res.status(400).json({ error: 'Missing target endpoint parameter' });
  }

  if (!isAuthorized(req)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  if (!isAllowedEndpoint(endpoint)) {
    return res.status(403).json({ error: 'Endpoint not allowed' });
  }

  if (isRateLimited(clientKeyOf(req))) {
    res.setHeader('Retry-After', String(Math.ceil(RATE_LIMIT_WINDOW_MS / 1000)));
    return res.status(429).json({ error: 'Too many requests' });
  }

  const apiKey = process.env.SPOONACULAR_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Server API key missing' });
  }

  try {
    const response = await axios.get(`https://api.spoonacular.com/${endpoint}`, {
      params: {
        ...queryParams,
        apiKey,
      },
      timeout: UPSTREAM_TIMEOUT_MS,
    });

    return res.status(200).json(response.data);
  } catch {
    // Never forward upstream error bodies: they leak API/account detail (SEC-001).
    return res.status(502).json({ error: 'Recipe API request failed' });
  }
}
