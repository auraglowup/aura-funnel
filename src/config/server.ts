import 'server-only';

/**
 * Server-only configuration. Upstream is the production backend until a staging
 * base is decided (see pending-decisions.ts → stagingApiBase).
 */
export const UPSTREAM_API_BASE = (process.env.UPSTREAM_API_BASE ?? 'https://fal-proxy-nine.vercel.app').replace(
  /\/$/,
  '',
);
export const UPSTREAM_PATH_PREFIX = '/api/v1'; // §6 / §13 #3 — not /v1
