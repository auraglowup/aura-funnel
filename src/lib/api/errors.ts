/** Error code → l10n key mapping (§6.8) and Face Harmony error classification (§6.4). */
import { ApiError, type ErrorCode } from './types';

/** Keys exist in messages/{en,tr}.json (exported from strings.dart). */
const CODE_TO_KEY: Partial<Record<ErrorCode, string>> = {
  NO_FACE: 'aeErrNoFace',
  MULTIPLE_FACES: 'aeErrMultiFace',
  FACE_NOT_VISIBLE: 'aeErrNotVisible',
  TOO_BLURRY: 'aeErrBlurry',
  POOR_LIGHTING: 'aeErrLighting',
  OBSTRUCTED: 'aeErrObstructed',
  HEAVY_FILTER: 'aeErrFilter',
  CONCURRENT_LIMIT: 'aeErrConcurrent',
  OWNERSHIP_REQUIRED: 'procErrOwnership',
  TOO_MANY_PROCEDURES: 'procErrTooMany',
  MIXED_CATEGORIES: 'procErrMixed',
  // Neutral wording — never mention age (§6.3 rule 5, §14.1).
  AGE_RESTRICTED: 'procErrRestricted',
  PUBLIC_FIGURE: 'procErrPublicFigure',
  MODERATION_FETCH_ERROR: 'procErrModerationFetch',
  OUTPUT_MODERATION: 'procErrModerationFetch',
};

export const GENERIC_ERROR_KEY = 'aeErrGeneric';

/** Aesthetic (Glow Guide) has its own copy for these codes — standalone_selfie_screen.dart. */
const AESTHETIC_OVERRIDES: Partial<Record<ErrorCode, string>> = {
  INAPPROPRIATE_CONTENT: 'aeErrInappropriate',
  MINOR_DETECTED: 'aeErrMinor', // neutral: "This photo cannot be processed."
  OUTPUT_MODERATION: 'aeErrOutputMod',
};

/**
 * The shared copy for TOO_MANY_PROCEDURES hardcodes "6" (§13 #2). The web uses its
 * own key with the limit from pending-decisions.ts.
 */
export const TOO_MANY_KEY = 'webProcErrTooMany';

export type GenerationFeature = 'procedure' | 'aesthetic';

export type GenerationErrorAction =
  | { kind: 'paywall' }
  | { kind: 'message'; key: string; retryable: boolean; values?: Record<string, number> };

/** What the UI should do for a generation (aesthetic/procedure) error code. */
export function generationErrorAction(
  code: string | null | undefined,
  feature: GenerationFeature = 'procedure',
  maxProcedures?: number,
): GenerationErrorAction {
  if (code === 'CREDIT_REQUIRED' || code === 'PRO_REQUIRED' || code === 'PRO_REQUIRED_MULTI') return { kind: 'paywall' };
  const retryable = code === 'MODERATION_FETCH_ERROR' || code === 'OUTPUT_MODERATION' || code === 'CONCURRENT_LIMIT';
  if (code === 'TOO_MANY_PROCEDURES' && maxProcedures !== undefined) {
    return { kind: 'message', key: TOO_MANY_KEY, retryable: false, values: { max: maxProcedures } };
  }
  const c = code as ErrorCode;
  const key = (code && ((feature === 'aesthetic' && AESTHETIC_OVERRIDES[c]) || CODE_TO_KEY[c])) || GENERIC_ERROR_KEY;
  return { kind: 'message', key, retryable };
}

export function errorMessageKey(code: string | null | undefined, feature: GenerationFeature = 'procedure'): string {
  const a = generationErrorAction(code, feature);
  return a.kind === 'message' ? a.key : GENERIC_ERROR_KEY;
}

export type FaceHarmonyErrorKind = 'busy' | 'timeout' | 'network' | 'failed';

const BUSY_STATUSES = new Set([429, 502, 503, 504]);
const BUSY_MESSAGE = /HTTP (429|500|502|503|504)|UNAVAILABLE|overloaded/i;

/** Mirrors face_harmony_screen.dart error handling (§6.4). */
export function classifyFaceHarmonyError(err: unknown): FaceHarmonyErrorKind {
  if (err instanceof ApiError) {
    if (err.status === 408) return 'timeout';
    if (BUSY_STATUSES.has(err.status) || err.code === 'MODEL_BUSY' || BUSY_MESSAGE.test(err.message)) return 'busy';
    return 'failed';
  }
  if (err instanceof DOMException && (err.name === 'TimeoutError' || err.name === 'AbortError')) return 'timeout';
  if (err instanceof TypeError) return 'network'; // fetch() network failure
  if (err instanceof Error && BUSY_MESSAGE.test(err.message)) return 'busy';
  return 'failed';
}
