/**
 * Minimal structural types for the Vercel Node runtime request/response pair.
 *
 * The handler only touches this small surface, so it declares it locally instead
 * of depending on `@vercel/node` (whose transitive tree carried nine advisories —
 * @fastify/busboy, ajv, glob, minimatch, path-to-regexp). The Vercel runtime
 * injects real Node objects, which structurally satisfy these interfaces.
 */

/** Header/query values are single values or repeated values. */
export type HeaderValue = string | string[] | undefined;

export interface ProxyRequest {
  method?: string;
  query: Record<string, HeaderValue>;
  headers: Record<string, HeaderValue>;
  socket?: { remoteAddress?: string } | null;
}

export interface ProxyResponse {
  setHeader(name: string, value: string): void;
  status(code: number): { json(body: unknown): void };
}
