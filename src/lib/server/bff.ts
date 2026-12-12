import 'server-only';

import { applyEntitlementToQuery, applyEntitlementToUpstream } from '@/lib/entitlement/server';
import type { Entitlement } from '@/lib/entitlement/types';
import type { BffRoute } from './bff-routes';

export class BffError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export interface UpstreamRequest {
  /** Path relative to the upstream /api/v1 prefix, with query string. */
  pathWithQuery: string;
  body: string | undefined;
}

function pickKeys(obj: Record<string, unknown>, allowed: readonly string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of allowed) if (Object.hasOwn(obj, k)) out[k] = obj[k];
  return out;
}

/**
 * Build the upstream request from an allow-listed route. Everything the client
 * sent that is not explicitly allowed is dropped; deviceId comes from the cookie
 * and the premium flag from the server-side entitlement.
 */
export function buildUpstreamRequest(args: {
  route: BffRoute;
  segments: readonly string[];
  query: URLSearchParams;
  rawBody: string | undefined;
  deviceId: string;
  entitlement: Entitlement;
}): UpstreamRequest {
  const { route, segments, query, rawBody, deviceId, entitlement } = args;

  let q = new URLSearchParams();
  for (const k of route.allowedQuery) {
    const v = query.get(k);
    if (v !== null) q.set(k, v);
  }
  if (route.deviceIdIn === 'query') q.set('deviceId', deviceId);
  if (route.injectPremium && route.method === 'GET') q = applyEntitlementToQuery(q, entitlement);

  let body: string | undefined;
  if (route.method === 'POST' || route.method === 'PATCH') {
    let parsed: unknown;
    try {
      parsed = rawBody ? JSON.parse(rawBody) : {};
    } catch {
      throw new BffError(400, 'Invalid JSON body');
    }
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      throw new BffError(400, 'Body must be a JSON object');
    }
    let payload = pickKeys(parsed as Record<string, unknown>, route.allowedBody);
    if (route.deviceIdIn === 'body') payload.deviceId = deviceId;
    if (route.injectPremium) payload = applyEntitlementToUpstream(payload, entitlement);
    body = JSON.stringify(payload);
  }

  const path = '/' + segments.map(encodeURIComponent).join('/');
  const qs = q.toString();
  return { pathWithQuery: qs ? `${path}?${qs}` : path, body };
}

/** Fixed-window in-memory limiter. Per server instance only — use a shared store (e.g. Upstash) in production. */
export class RateLimiter {
  private hits = new Map<string, { count: number; resetAt: number }>();

  constructor(private now: () => number = Date.now) {}

  check(key: string, limit: number, windowMs: number): { ok: boolean; retryAfterSec: number } {
    const t = this.now();
    const cur = this.hits.get(key);
    if (!cur || cur.resetAt <= t) {
      this.hits.set(key, { count: 1, resetAt: t + windowMs });
      if (this.hits.size > 10_000) this.sweep(t);
      return { ok: true, retryAfterSec: 0 };
    }
    cur.count++;
    if (cur.count > limit) return { ok: false, retryAfterSec: Math.ceil((cur.resetAt - t) / 1000) };
    return { ok: true, retryAfterSec: 0 };
  }

  private sweep(t: number) {
    for (const [k, v] of this.hits) if (v.resetAt <= t) this.hits.delete(k);
  }
}

/** Error code the client maps to the (hard) paywall. */
export const PRO_REQUIRED = 'PRO_REQUIRED';

/**
 * Hard paywall, enforced on the server: generation starts are refused unless the
 * server entitlement says Pro. The client paywall is only the UI for this rule.
 */
export function refusesWithoutPro(route: Pick<BffRoute, 'generates'>, entitlement: Entitlement, previewRequiresPro: boolean): boolean {
  return previewRequiresPro && route.generates === true && entitlement.isPro !== true;
}
