/**
 * BFF → fal-proxy (§5.2 #6). Allow-listed routes only; deviceId from the httpOnly
 * cookie; premium flag from the server entitlement module; per-device rate limit.
 */
import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { COOKIES } from '@/config/app';
import { UPSTREAM_API_BASE, UPSTREAM_PATH_PREFIX } from '@/config/server';
import { resolveEntitlement } from '@/lib/entitlement/server';
import { decidedValue, DECISIONS } from '@/config/pending-decisions';
import { BffError, buildUpstreamRequest, PRO_REQUIRED, RateLimiter, refusesWithoutPro } from '@/lib/server/bff';
import { MAX_BODY_BYTES, matchRoute, RATE_LIMITS } from '@/lib/server/bff-routes';
import { deviceIdCookie, isHttpsRequest, resolveDeviceId } from '@/lib/server/device-id';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// Face Harmony is synchronous and can take ~120 s (§6.4).
export const maxDuration = 130;

const limiter = new RateLimiter();

const json = (status: number, error: string, code?: string, headers?: HeadersInit) =>
  NextResponse.json({ error, ...(code ? { code } : {}) }, { status, headers });

async function handle(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await ctx.params;
  const route = matchRoute(req.method, segments);
  if (!route) return json(404, 'Not found');

  const jar = await cookies();
  const { deviceId, isNew } = resolveDeviceId(jar.get(COOKIES.deviceId)?.value);

  const finish = (res: NextResponse) => {
    if (isNew) res.cookies.set(deviceIdCookie(deviceId, isHttpsRequest(req)));
    return res;
  };

  const { limit, windowMs } = RATE_LIMITS[route.bucket];
  const rl = limiter.check(`${deviceId}:${route.bucket}`, limit, windowMs);
  if (!rl.ok) return finish(json(429, 'Too many requests', undefined, { 'Retry-After': String(rl.retryAfterSec) }));

  let rawBody: string | undefined;
  if (route.method === 'POST' || route.method === 'PATCH') {
    const declared = Number(req.headers.get('content-length') ?? 0);
    if (declared > MAX_BODY_BYTES) return finish(json(413, 'Payload too large'));
    rawBody = await req.text();
    if (rawBody.length > MAX_BODY_BYTES) return finish(json(413, 'Payload too large'));
  }

  const entitlement = route.injectPremium || route.generates ? await resolveEntitlement({ deviceId, userId: null }) : null;
  const previewRequiresPro = decidedValue(DECISIONS.previewRequiresPro) === true;
  if (entitlement && refusesWithoutPro(route, entitlement, previewRequiresPro)) {
    return finish(json(402, 'Pro required', PRO_REQUIRED));
  }

  let upstream;
  try {
    upstream = buildUpstreamRequest({
      route,
      segments,
      query: req.nextUrl.searchParams,
      rawBody,
      deviceId,
      // Only used when route.injectPremium; fail-closed default otherwise.
      entitlement: entitlement ?? { isPro: false, source: 'none', checkedAt: new Date().toISOString() },
    });
  } catch (e) {
    if (e instanceof BffError) return finish(json(e.status, e.message));
    throw e;
  }

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (upstream.body !== undefined) headers['Content-Type'] = 'application/json';
  const inm = req.headers.get('if-none-match');
  if (route.etag && inm) headers['If-None-Match'] = inm;

  let res: Response;
  try {
    res = await fetch(`${UPSTREAM_API_BASE}${UPSTREAM_PATH_PREFIX}${upstream.pathWithQuery}`, {
      method: route.method,
      headers,
      body: upstream.body,
      signal: AbortSignal.timeout(route.timeoutMs),
      cache: 'no-store',
    });
  } catch (e) {
    const timedOut = e instanceof DOMException && e.name === 'TimeoutError';
    return finish(json(timedOut ? 504 : 502, timedOut ? 'HTTP 504' : 'HTTP 502'));
  }

  const outHeaders = new Headers({ 'Cache-Control': 'no-store' });
  const ct = res.headers.get('content-type');
  if (ct) outHeaders.set('Content-Type', ct);
  if (route.etag) {
    const etag = res.headers.get('etag');
    if (etag) outHeaders.set('ETag', etag);
    outHeaders.set('Cache-Control', 'private, no-cache');
  }
  const body = res.status === 304 || res.status === 204 ? null : await res.arrayBuffer();
  return finish(new NextResponse(body, { status: res.status, headers: outHeaders }));
}

export { handle as GET, handle as POST, handle as PATCH, handle as DELETE };
