import { describe, expect, it } from 'vitest';
import { gateDecision, isGatedPath, safeNextPath, splitLocale } from './gate';

describe('gateDecision (§8.1)', () => {
  const none = {};
  const gated = { gate: '1', onboarded: '1' };

  it('keeps the /start landings and disclaimer open', () => {
    expect(gateDecision('/start', '', none)).toEqual({ action: 'allow' });
    expect(gateDecision('/start/nose', '?utm_content=x', none)).toEqual({ action: 'allow' });
    expect(gateDecision('/welcome/disclaimer', '', none)).toEqual({ action: 'allow' });
  });

  it.each([
    '/quiz/age',
    '/photo-guide',
    '/scan',
    '/processing',
    '/email',
    '/result',
    '/app',
    '/app/procedures/surgical',
    '/paywall',
    '/get-the-app',
    '/account',
    '/login',
    '/checkout/success',
  ])('requires the gate for %s', (path) => {
    const d = gateDecision(path, '?a=1', none);
    expect(d).toEqual({ action: 'redirect', to: `/welcome/disclaimer?next=${encodeURIComponent(`${path}?a=1`)}` });
    expect(gateDecision(path, '', gated)).toEqual({ action: 'allow' });
  });

  it('sends /app back to the funnel until quiz + Face Harmony are done', () => {
    expect(gateDecision('/app', '', { gate: '1' })).toEqual({ action: 'redirect', to: '/start' });
    expect(gateDecision('/app/procedures/surgical', '?preselect=a', { gate: '1' })).toEqual({ action: 'redirect', to: '/start' });
    expect(gateDecision('/app', '', { gate: '1', onboarded: '1' })).toEqual({ action: 'allow' });
    // Other gated pages only need the disclaimer.
    expect(gateDecision('/account', '', { gate: '1' })).toEqual({ action: 'allow' });
    expect(gateDecision('/quiz/age', '', { gate: '1' })).toEqual({ action: 'allow' });
  });

  it('does not gate look-alike paths', () => {
    expect(isGatedPath('/application')).toBe(false);
    expect(isGatedPath('/starter')).toBe(false);
    expect(isGatedPath('/scanner')).toBe(false);
    expect(isGatedPath('/results')).toBe(false);
  });

  it('remembers under-18 users everywhere', () => {
    expect(gateDecision('/start', '', { blocked: '1', gate: '1' })).toEqual({ action: 'redirect', to: '/blocked' });
    expect(gateDecision('/blocked', '', { blocked: '1' })).toEqual({ action: 'allow' });
    expect(gateDecision('/blocked', '', none)).toEqual({ action: 'redirect', to: '/start' });
  });
});

describe('safeNextPath — no open redirects', () => {
  it.each([
    [null, '/quiz/age'],
    ['/quiz/goal', '/quiz/goal'],
    ['/app?x=1', '/app?x=1'],
    ['https://evil.com', '/quiz/age'],
    ['//evil.com', '/quiz/age'],
    ['/\\evil.com', '/quiz/age'],
    ['javascript:alert(1)', '/quiz/age'],
    ['/welcome/disclaimer', '/quiz/age'],
    ['/a\r\nSet-Cookie: x', '/quiz/age'],
  ])('%s → %s', (input, out) => {
    expect(safeNextPath(input)).toBe(out);
  });
});

describe('splitLocale', () => {
  const L = ['en', 'tr'];
  it('handles prefixed and unprefixed paths', () => {
    expect(splitLocale('/tr/quiz/age', L, 'en')).toEqual({ locale: 'tr', path: '/quiz/age', prefixed: true });
    expect(splitLocale('/tr', L, 'en')).toEqual({ locale: 'tr', path: '/', prefixed: true });
    expect(splitLocale('/start', L, 'en')).toEqual({ locale: 'en', path: '/start', prefixed: false });
    expect(splitLocale('/trending', L, 'en')).toEqual({ locale: 'en', path: '/trending', prefixed: false });
  });
});
