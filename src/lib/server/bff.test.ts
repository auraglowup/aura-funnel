import { describe, expect, it } from 'vitest';
import type { Entitlement } from '@/lib/entitlement/types';
import { BffError, buildUpstreamRequest, RateLimiter } from './bff';
import { BFF_ROUTES, matchRoute } from './bff-routes';
import { isValidDeviceId, resolveDeviceId } from './device-id';

const DEVICE = '2f1d3c4b-5a6e-4f70-8a9b-0c1d2e3f4a5b';
const notPro: Entitlement = { isPro: false, source: 'none', checkedAt: 'now' };
const pro: Entitlement = { isPro: true, source: 'stripe', checkedAt: 'now' };

function build(method: string, path: string, opts: { body?: unknown; query?: string; entitlement?: Entitlement } = {}) {
  const segments = path.split('/').filter(Boolean);
  const route = matchRoute(method, segments);
  if (!route) throw new Error(`no route for ${method} ${path}`);
  const out = buildUpstreamRequest({
    route,
    segments,
    query: new URLSearchParams(opts.query ?? ''),
    rawBody: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    deviceId: DEVICE,
    entitlement: opts.entitlement ?? notPro,
  });
  return { route, ...out, json: out.body ? JSON.parse(out.body) : undefined };
}

describe('matchRoute allow-list', () => {
  it('matches every documented endpoint (§6)', () => {
    expect(matchRoute('GET', ['aesthetic', 'styles'])?.id).toBe('aesthetic.styles');
    expect(matchRoute('PATCH', ['aesthetic', 'generations', 'job_1', 'favorite'])?.id).toBe('aesthetic.favorite');
    expect(matchRoute('DELETE', ['procedures', 'previews', 'abc-123'])?.id).toBe('procedures.delete');
    expect(matchRoute('POST', ['face-harmony'])?.id).toBe('faceHarmony.analyze');
    expect(matchRoute('GET', ['credits'])?.id).toBe('credits.get');
    expect(BFF_ROUTES).toHaveLength(13);
  });
  it('rejects unknown paths, wrong methods and unsafe ids', () => {
    expect(matchRoute('GET', ['admin'])).toBeNull();
    expect(matchRoute('POST', ['credits'])).toBeNull();
    expect(matchRoute('GET', ['procedures', 'previews', '..'])).toBeNull();
    expect(matchRoute('GET', ['procedures', 'previews', 'a b'])).toBeNull();
  });
});

describe('buildUpstreamRequest — client cannot claim premium (§5, §13 #1)', () => {
  const forged = {
    requestId: 'r1',
    styleId: 'kpop',
    imageBase64: 'AAA',
    imageMime: 'image/jpeg',
    isPremium: true,
    is_premium: true,
    IsPremium: 'yes',
    deviceId: 'someone-elses-device',
    credits: 999,
  };

  it('aesthetic start: overwrites premium with server value and deviceId with cookie', () => {
    const { json, pathWithQuery } = build('POST', 'aesthetic/generations', { body: forged });
    expect(pathWithQuery).toBe('/aesthetic/generations');
    expect(json).toEqual({
      requestId: 'r1',
      styleId: 'kpop',
      imageBase64: 'AAA',
      imageMime: 'image/jpeg',
      deviceId: DEVICE,
      isPremium: false,
    });
  });

  it('procedure start: same, and keeps the contract fields', () => {
    const { json } = build('POST', 'procedures/previews', {
      body: { ...forged, procedureIds: ['rhinoplasty'], intensity: 'natural', ownershipConfirmed: true },
    });
    expect(json).toMatchObject({
      procedureIds: ['rhinoplasty'],
      ownershipConfirmed: true,
      isPremium: false,
      deviceId: DEVICE,
    });
    expect(json).not.toHaveProperty('credits');
    expect(json).not.toHaveProperty('is_premium');
  });

  it('passes a real server-side entitlement through', () => {
    expect(build('POST', 'aesthetic/generations', { body: forged, entitlement: pro }).json.isPremium).toBe(true);
  });

  it('credits: forged query is replaced', () => {
    const { pathWithQuery } = build('GET', 'credits', { query: 'isPremium=true&deviceId=x&is_premium=1' });
    const q = new URLSearchParams(pathWithQuery.split('?')[1]);
    expect(q.get('deviceId')).toBe(DEVICE);
    expect(q.getAll('isPremium')).toEqual(['false']);
    expect(q.has('is_premium')).toBe(false);
  });

  it('routes without premium never forward a premium flag', () => {
    const { json } = build('POST', 'face-harmony', {
      body: { lang: 'tr', imageBase64: 'A', imageMime: 'image/jpeg', isPremium: true },
    });
    expect(json).toEqual({ lang: 'tr', imageBase64: 'A', imageMime: 'image/jpeg', deviceId: DEVICE });
  });

  it('list endpoints keep only allowed query params', () => {
    const { pathWithQuery } = build('GET', 'procedures/previews', {
      query: 'category=surgical&limit=50&offset=0&evil=1',
    });
    expect(pathWithQuery).toBe(`/procedures/previews?category=surgical&limit=50&offset=0&deviceId=${DEVICE}`);
  });

  it('catalog/styles do not leak deviceId', () => {
    expect(build('GET', 'procedures/catalog', { query: 'category=surgical' }).pathWithQuery).toBe(
      '/procedures/catalog?category=surgical',
    );
    expect(build('GET', 'aesthetic/styles').pathWithQuery).toBe('/aesthetic/styles');
  });

  it('rejects non-object JSON bodies', () => {
    const segments = ['face-harmony'];
    const route = matchRoute('POST', segments)!;
    for (const rawBody of ['not json', '[1]', 'null']) {
      expect(() =>
        buildUpstreamRequest({
          route,
          segments,
          query: new URLSearchParams(),
          rawBody,
          deviceId: DEVICE,
          entitlement: notPro,
        }),
      ).toThrow(BffError);
    }
  });
});

describe('device id', () => {
  it('accepts v4 UUIDs only and regenerates otherwise', () => {
    expect(isValidDeviceId(DEVICE)).toBe(true);
    expect(resolveDeviceId(DEVICE)).toEqual({ deviceId: DEVICE, isNew: false });
    for (const bad of [undefined, '', 'abc', "'; drop table", '2f1d3c4b-5a6e-1f70-8a9b-0c1d2e3f4a5b']) {
      const r = resolveDeviceId(bad);
      expect(r.isNew).toBe(true);
      expect(isValidDeviceId(r.deviceId)).toBe(true);
    }
  });
});

describe('RateLimiter', () => {
  it('limits per key within a window and resets after it', () => {
    let t = 0;
    const rl = new RateLimiter(() => t);
    expect(rl.check('a', 2, 1000).ok).toBe(true);
    expect(rl.check('a', 2, 1000).ok).toBe(true);
    expect(rl.check('a', 2, 1000)).toEqual({ ok: false, retryAfterSec: 1 });
    expect(rl.check('b', 2, 1000).ok).toBe(true);
    t = 1000;
    expect(rl.check('a', 2, 1000).ok).toBe(true);
  });
});

describe('isHttpsRequest', () => {
  const req = (proto: string | null, protocol = 'http:') => ({
    headers: new Headers(proto ? { 'x-forwarded-proto': proto } : {}),
    nextUrl: { protocol },
  });
  it('trusts the proxy header, then the URL', async () => {
    const { isHttpsRequest } = await import('@/lib/server/device-id');
    expect(isHttpsRequest(req('https'))).toBe(true);
    expect(isHttpsRequest(req('http', 'https:'))).toBe(false);
    expect(isHttpsRequest(req(null, 'https:'))).toBe(true);
    expect(isHttpsRequest(req(null))).toBe(false); // local production build on http://localhost
  });
});

describe('hard paywall (previewRequiresPro)', () => {
  const free: Entitlement = { isPro: false, source: 'none', checkedAt: '2026-12-05T00:00:00Z' };
  const pro: Entitlement = { ...free, isPro: true };
  it('refuses generation starts without server-side Pro', async () => {
    const { refusesWithoutPro } = await import('./bff');
    const start = BFF_ROUTES.find((r) => r.id === 'procedures.start')!;
    const look = BFF_ROUTES.find((r) => r.id === 'aesthetic.start')!;
    const fh = BFF_ROUTES.find((r) => r.id.startsWith('faceHarmony'))!;
    expect(refusesWithoutPro(start, free, true)).toBe(true);
    expect(refusesWithoutPro(look, free, true)).toBe(true);
    expect(refusesWithoutPro(start, pro, true)).toBe(false);
    expect(refusesWithoutPro(fh, free, true)).toBe(false); // Face Harmony stays free
    expect(refusesWithoutPro(start, free, false)).toBe(false);
  });
});
