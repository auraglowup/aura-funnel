/**
 * BFF allow-list (§5.2 #6, §6). Only these method + path pairs are forwarded.
 * Paths are relative to /api/proxy on our side and /api/v1 upstream.
 * Body/query fields are allow-listed per route; deviceId and the premium flag are
 * always set server-side, never taken from the client.
 */
import { TIMEOUTS } from '@/config/app';

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

export interface BffRoute {
  id: string;
  method: HttpMethod;
  /** Path segments; ':id' matches a single safe id segment. */
  pattern: readonly string[];
  /** Upstream needs the premium flag (legacy contract §5.1) → injected from entitlement. */
  injectPremium: boolean;
  /** Where deviceId goes upstream. */
  deviceIdIn: 'query' | 'body' | 'none';
  allowedQuery: readonly string[];
  allowedBody: readonly string[];
  timeoutMs: number;
  /** Rate-limit bucket. */
  bucket: 'read' | 'write' | 'generate' | 'analyze';
  /** Upstream supports ETag/If-None-Match. */
  etag?: boolean;
  /** Generation start: refused for non-Pro devices when `previewRequiresPro` is decided (hard paywall). */
  generates?: boolean;
}

const r = (route: Omit<BffRoute, 'timeoutMs' | 'allowedQuery' | 'allowedBody'> & Partial<BffRoute>): BffRoute => ({
  timeoutMs: TIMEOUTS.defaultMs,
  allowedQuery: [],
  allowedBody: [],
  ...route,
});

export const BFF_ROUTES: readonly BffRoute[] = [
  // Aesthetic (§6.2)
  r({
    id: 'aesthetic.styles',
    method: 'GET',
    pattern: ['aesthetic', 'styles'],
    injectPremium: false,
    deviceIdIn: 'none',
    bucket: 'read',
    etag: true,
  }),
  r({
    id: 'aesthetic.start',
    method: 'POST',
    pattern: ['aesthetic', 'generations'],
    injectPremium: true,
    generates: true,
    deviceIdIn: 'body',
    bucket: 'generate',
    allowedBody: ['requestId', 'styleId', 'imageBase64', 'imageMime', 'intensity'],
  }),
  r({
    id: 'aesthetic.job',
    method: 'GET',
    pattern: ['aesthetic', 'generations', ':id'],
    injectPremium: false,
    deviceIdIn: 'query',
    bucket: 'read',
  }),
  r({
    id: 'aesthetic.list',
    method: 'GET',
    pattern: ['aesthetic', 'generations'],
    injectPremium: false,
    deviceIdIn: 'query',
    bucket: 'read',
    allowedQuery: ['styleId', 'limit', 'offset'],
  }),
  r({
    id: 'aesthetic.delete',
    method: 'DELETE',
    pattern: ['aesthetic', 'generations', ':id'],
    injectPremium: false,
    deviceIdIn: 'query',
    bucket: 'write',
  }),
  r({
    id: 'aesthetic.favorite',
    method: 'PATCH',
    pattern: ['aesthetic', 'generations', ':id', 'favorite'],
    injectPremium: false,
    deviceIdIn: 'body',
    bucket: 'write',
    allowedBody: ['isFavorite'],
  }),
  // Procedures (§6.3)
  r({
    id: 'procedures.catalog',
    method: 'GET',
    pattern: ['procedures', 'catalog'],
    injectPremium: false,
    deviceIdIn: 'none',
    bucket: 'read',
    etag: true,
    allowedQuery: ['category'],
  }),
  r({
    id: 'procedures.start',
    method: 'POST',
    pattern: ['procedures', 'previews'],
    injectPremium: true,
    generates: true,
    deviceIdIn: 'body',
    bucket: 'generate',
    allowedBody: ['requestId', 'procedureIds', 'imageBase64', 'imageMime', 'intensity', 'ownershipConfirmed'],
  }),
  r({
    id: 'procedures.preview',
    method: 'GET',
    pattern: ['procedures', 'previews', ':id'],
    injectPremium: false,
    deviceIdIn: 'query',
    bucket: 'read',
  }),
  r({
    id: 'procedures.list',
    method: 'GET',
    pattern: ['procedures', 'previews'],
    injectPremium: false,
    deviceIdIn: 'query',
    bucket: 'read',
    allowedQuery: ['category', 'limit', 'offset'],
  }),
  r({
    id: 'procedures.delete',
    method: 'DELETE',
    pattern: ['procedures', 'previews', ':id'],
    injectPremium: false,
    deviceIdIn: 'query',
    bucket: 'write',
  }),
  // Face Harmony (§6.4) — sync, up to 120 s
  r({
    id: 'faceHarmony.analyze',
    method: 'POST',
    pattern: ['face-harmony'],
    injectPremium: false,
    deviceIdIn: 'body',
    bucket: 'analyze',
    allowedBody: ['lang', 'imageBase64', 'imageMime'],
    timeoutMs: TIMEOUTS.faceHarmonyMs + 5_000,
  }),
  // Credits (§6.5)
  r({
    id: 'credits.get',
    method: 'GET',
    pattern: ['credits'],
    injectPremium: true,
    deviceIdIn: 'query',
    bucket: 'read',
  }),
];

const SAFE_ID = /^[A-Za-z0-9_-]{1,128}$/;

export function matchRoute(method: string, segments: readonly string[]): BffRoute | null {
  for (const route of BFF_ROUTES) {
    if (route.method !== method || route.pattern.length !== segments.length) continue;
    const ok = route.pattern.every((p, i) => (p === ':id' ? SAFE_ID.test(segments[i]) : p === segments[i]));
    if (ok) return route;
  }
  return null;
}

/** Requests per window, per device, per bucket (single-instance; see README for prod). */
export const RATE_LIMITS: Record<BffRoute['bucket'], { limit: number; windowMs: number }> = {
  read: { limit: 120, windowMs: 60_000 },
  write: { limit: 30, windowMs: 60_000 },
  generate: { limit: 6, windowMs: 60_000 },
  analyze: { limit: 4, windowMs: 60_000 },
};

export const MAX_BODY_BYTES = 12 * 1024 * 1024; // 1536px JPEG @0.85 as base64 is far below this
