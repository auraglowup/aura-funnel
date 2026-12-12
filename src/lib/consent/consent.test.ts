import { describe, expect, it } from 'vitest';
import { CONSENT_MAX_AGE_SECONDS, CONSENT_VERSION, decodeConsent, encodeConsent, readCookie } from './consent';

describe('consent cookie', () => {
  const now = Date.UTC(2026, 0, 1);
  it('round-trips choices', () => {
    expect(decodeConsent(encodeConsent({ analytics: true, marketing: false }, now), now)).toEqual({
      v: CONSENT_VERSION,
      at: now / 1000,
      analytics: true,
      marketing: false,
    });
  });
  it('asks again when missing, malformed, stale or expired', () => {
    expect(decodeConsent(null, now)).toBeNull();
    expect(decodeConsent('%7Bbroken', now)).toBeNull();
    expect(decodeConsent(encodeURIComponent(JSON.stringify({ v: 0, at: now / 1000, analytics: true })), now)).toBeNull();
    const old = encodeConsent({ analytics: true, marketing: true }, now);
    expect(decodeConsent(old, now + (CONSENT_MAX_AGE_SECONDS + 1) * 1000)).toBeNull();
  });
  it('treats anything but true as no consent', () => {
    const raw = encodeURIComponent(JSON.stringify({ v: CONSENT_VERSION, at: now / 1000, analytics: 'yes', marketing: 1 }));
    expect(decodeConsent(raw, now)).toMatchObject({ analytics: false, marketing: false });
  });
  it('reads a cookie by exact name', () => {
    expect(readCookie('a=1; aura_consent=x; aura_consent_old=y', 'aura_consent')).toBe('x');
    expect(readCookie('aura_consent_old=y', 'aura_consent')).toBeNull();
  });
});
