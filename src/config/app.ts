/** Settled, non-controversial constants (open questions live in pending-decisions.ts). */

export const LOCALES = ['en', 'tr'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

/** Browser-side API base: always the BFF, never the upstream directly (§5.2 #6). */
export const CLIENT_API_BASE = '/api/proxy';

export const COOKIES = {
  deviceId: 'aura_did',
  /** Disclaimer + 18+ accepted (§8.1). */
  gate: 'aura_gate',
  /** Funnel finished (quiz + Face Harmony). Flow routing only, not security: /app needs it. */
  onboarded: 'aura_ob_done',
} as const;

export const DEVICE_ID_MAX_AGE_SECONDS = 60 * 60 * 24 * 365 * 2; // 2 years (§7)

export const APP_STORE_URL = 'https://apps.apple.com/app/id6757385141';

/**
 * Legal pages live in this app (src/app/[locale]/{privacy,terms,kvkk}). The
 * mobile app links here too, so keep the paths stable. Unprefixed paths let the
 * locale middleware send Turkish visitors to /tr/....
 */
export const LEGAL_URLS = {
  privacy: '/privacy',
  terms: '/terms',
  kvkk: '/kvkk',
} as const;

export const LEGAL_CONTACT_EMAIL = 'seckindesign@proton.me';

/** Bump when the legal texts change; shown on every legal page. */
export const LEGAL_UPDATED = '2026-12-22';

/** Image upload contract (§6, §9). */
export const IMAGE = {
  maxEdgePx: 1536,
  jpegQuality: 0.85,
  maxUploadBytes: 15 * 1024 * 1024,
  mime: 'image/jpeg',
} as const;

/** Async job polling (§6.6). */
export const POLLING = {
  intervalMs: 3000,
  maxAttempts: 40,
} as const;

export const TIMEOUTS = {
  defaultMs: 30_000,
  faceHarmonyMs: 120_000,
} as const;

/** Signed result URLs expire ~1h; refetch lists older than this (§6.6). */
export const SIGNED_URL_TTL_MS = 50 * 60 * 1000;
