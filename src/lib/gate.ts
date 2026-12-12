/**
 * Entry gating (§8.1, §14.1). Pure functions — used by middleware and tested directly.
 *
 * /start and /start/<angle> are the SSR ad landings and stay open. The quiz and
 * everything after it require the disclaimer + 18+ confirmation (cookie `aura_gate=1`). A user who
 * said they are under 18 is remembered (`aura_blocked=1`) and always sent to /blocked.
 */

export const GATE_COOKIE_VALUE = '1';
export const BLOCKED_COOKIE = 'aura_blocked';
export const DISCLAIMER_PATH = '/welcome/disclaimer';
export const BLOCKED_PATH = '/blocked';
/** First quiz step (src/funnel-config/quiz.json); kept literal so middleware doesn't load the quiz config. */
export const FIRST_QUIZ_PATH = '/quiz/age';

const GATED_PREFIXES = ['/quiz', '/photo-guide', '/scan', '/processing', '/email', '/result', '/app', '/paywall', '/checkout', '/get-the-app', '/account', '/login'];

const matchesPrefix = (path: string, prefix: string) =>
  prefix.endsWith('/') ? path.startsWith(prefix) : path === prefix || path.startsWith(`${prefix}/`);

export function isGatedPath(path: string): boolean {
  return GATED_PREFIXES.some((p) => matchesPrefix(path, p));
}

/** Only same-origin absolute paths; blocks `//evil.com`, `/\evil`, schemes and the gate pages themselves. */
export function safeNextPath(next: string | null | undefined, fallback = FIRST_QUIZ_PATH): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return fallback;
  if (/[\r\n]/.test(next)) return fallback;
  const pathOnly = next.split(/[?#]/)[0];
  if (pathOnly === DISCLAIMER_PATH || pathOnly === BLOCKED_PATH) return fallback;
  return next;
}

export type GateDecision = { action: 'allow' } | { action: 'redirect'; to: string };

/**
 * @param path pathname WITHOUT the locale prefix (e.g. `/quiz/age`).
 * @param search the original query string including `?`, or ''.
 */
export function gateDecision(
  path: string,
  search: string,
  cookies: { gate?: string; blocked?: string; onboarded?: string },
): GateDecision {
  const blocked = cookies.blocked === GATE_COOKIE_VALUE;
  if (blocked) return path === BLOCKED_PATH ? { action: 'allow' } : { action: 'redirect', to: BLOCKED_PATH };
  if (path === BLOCKED_PATH) return { action: 'redirect', to: '/start' };

  if (!isGatedPath(path)) return { action: 'allow' };
  if (cookies.gate === GATE_COOKIE_VALUE) {
    // The product screens come after the funnel: quiz + Face Harmony first.
    if (matchesPrefix(path, '/app') && cookies.onboarded !== GATE_COOKIE_VALUE) return { action: 'redirect', to: '/start' };
    return { action: 'allow' };
  }
  const next = encodeURIComponent(`${path}${search}`);
  return { action: 'redirect', to: `${DISCLAIMER_PATH}?next=${next}` };
}

/** Split `/tr/quiz/age` → { locale: 'tr', path: '/quiz/age' } given the known locales. */
export function splitLocale(
  pathname: string,
  locales: readonly string[],
  defaultLocale: string,
): { locale: string; path: string; prefixed: boolean } {
  const seg = pathname.split('/')[1];
  if (seg && locales.includes(seg)) {
    const rest = pathname.slice(seg.length + 1);
    return { locale: seg, path: rest === '' ? '/' : rest, prefixed: true };
  }
  return { locale: defaultLocale, path: pathname || '/', prefixed: false };
}
