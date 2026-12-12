/**
 * Cookie consent (§14.6). Pure helpers, safe on client and server.
 *
 * Stored in a first-party cookie (not httpOnly) so the server can read the
 * flags too, e.g. to send consent flags with server-side conversion events.
 * Necessary storage (gate, deviceId, consent itself, app data) never needs
 * consent. Analytics and marketing default to OFF until the user opts in.
 */
export const CONSENT_COOKIE = 'aura_consent';
/** Bump when categories or vendors change: everyone is asked again. */
export const CONSENT_VERSION = 1;
/** ~6 months, then ask again. */
export const CONSENT_MAX_AGE_SECONDS = 60 * 60 * 24 * 180;

export interface ConsentChoices {
  analytics: boolean;
  marketing: boolean;
}

export interface ConsentRecord extends ConsentChoices {
  v: number;
  /** Unix seconds. */
  at: number;
}

export const DENY_ALL: ConsentChoices = { analytics: false, marketing: false };
export const ALLOW_ALL: ConsentChoices = { analytics: true, marketing: true };

export function encodeConsent(choices: ConsentChoices, now = Date.now()): string {
  const r: ConsentRecord = { v: CONSENT_VERSION, at: Math.floor(now / 1000), ...choices };
  return encodeURIComponent(JSON.stringify(r));
}

/** null = no valid decision on record (unknown, stale version, malformed or expired) → ask. */
export function decodeConsent(raw: string | null | undefined, now = Date.now()): ConsentRecord | null {
  if (!raw) return null;
  try {
    const r = JSON.parse(decodeURIComponent(raw)) as Partial<ConsentRecord>;
    if (r.v !== CONSENT_VERSION || typeof r.at !== 'number') return null;
    if (now / 1000 - r.at > CONSENT_MAX_AGE_SECONDS) return null;
    return { v: r.v, at: r.at, analytics: r.analytics === true, marketing: r.marketing === true };
  } catch {
    return null;
  }
}

export function readCookie(cookieHeader: string, name: string): string | null {
  for (const part of cookieHeader.split(';')) {
    const i = part.indexOf('=');
    if (i > -1 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}
