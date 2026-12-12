/**
 * Funnel profile: the quiz answers and Face Harmony picks kept on this device
 * (`aura_onboarding_profile_v1`, same keys as mobile for the typed answers, §7).
 *
 * Web funnel (product decision 2026-12-05, flow modelled on our sima funnel):
 * /start/<angle> → /quiz/<step> (config: src/funnel-config/quiz.json) → /photo-guide →
 * /scan (Face Harmony, mandatory) → /processing → /result → procedure catalog →
 * hard paywall in front of the preview (decision previewRequiresPro).
 */
import { maxProceduresPerPreview } from '@/config/pending-decisions';
import { categoryOfCatalogId, categoryToSlug } from '@/lib/api/catalog-mapping';

export const AGE_RANGES = ['18–24', '25–34', '35–44', '45–54', '55+'] as const; // en-dash, as mobile
export const SKIN_TONES = ['light', 'medium_light', 'medium', 'medium_dark', 'dark', 'deep'] as const;
export const SKIN_TYPES = ['dry', 'oily', 'combo', 'sensitive', 'normal'] as const;
export const CATEGORIES = ['surgical', 'nonsurgical', 'makeup'] as const; // onboarding naming (§13 #7)
export const GOALS = ['event', 'long_term', 'curious'] as const;

export type AgeRange = (typeof AGE_RANGES)[number];
export type SkinTone = (typeof SKIN_TONES)[number];
export type SkinType = (typeof SKIN_TYPES)[number];
export type OnboardingCategory = (typeof CATEGORIES)[number];
export type Goal = (typeof GOALS)[number];

/**
 * Onboarding "procedure" choices. They do NOT match catalog IDs (§13 #6), so they are
 * stored as interest tags for personalization only — never used to drive a simulation.
 */
export const INTEREST_TAGS: Record<OnboardingCategory, readonly string[]> = {
  surgical: ['rhinoplasty', 'facelift', 'blepharoplasty', 'liposuction', 'breast'],
  nonsurgical: ['botox', 'fillers', 'laser', 'chemical_peel', 'microneedling'],
  makeup: ['contouring', 'eye_makeup', 'foundation', 'bridal', 'editorial'],
};

/** Answers with a fixed, mobile-compatible slot in the profile. Other quiz fields go to `answers`. */
export const TYPED_FIELDS = {
  ageRange: AGE_RANGES,
  skinTone: SKIN_TONES,
  skinType: SKIN_TYPES,
  category: CATEGORIES,
  goal: GOALS,
} as const;
export type TypedSingleField = keyof typeof TYPED_FIELDS;
export const isTypedSingleField = (f: string): f is TypedSingleField => f in TYPED_FIELDS;

export type AnswerValue = string | readonly string[];

export interface OnboardingProfile {
  ageRange: AgeRange | null;
  skinTone: SkinTone | null;
  skinType: SkinType | null;
  category: OnboardingCategory | null;
  procedures: string[];
  goal: Goal | null;
  /** Web-only quiz fields (config-driven) and the processing micro-questions. */
  answers: Record<string, AnswerValue>;
  /** Ad landing angle the user came in on (copy only). */
  angle: string | null;
  /** IndexedDB key of the Face Harmony selfie, reused by the catalog (web replacement for selfieLocalPath, §7). */
  selfieBlobKey: string | null;
  /** Catalog IDs (already mapped from Face Harmony IDs). */
  faceHarmonyPicks: string[];
  /** Quiz step id to resume at. */
  resumeStep: string | null;
  completed: boolean;
}

export const EMPTY_PROFILE: OnboardingProfile = {
  ageRange: null,
  skinTone: null,
  skinType: null,
  category: null,
  procedures: [],
  goal: null,
  answers: {},
  angle: null,
  selfieBlobKey: null,
  faceHarmonyPicks: [],
  resumeStep: null,
  completed: false,
};

/** Current answer for a quiz field (typed slot or `answers`). Empty multi-answers read as null. */
export function getAnswer(p: OnboardingProfile, field: string): AnswerValue | null {
  if (field === 'procedures') return p.procedures.length ? p.procedures : null;
  if (isTypedSingleField(field)) return p[field];
  return p.answers[field] ?? null;
}

/**
 * Where Face Harmony leads (§8.2): always the procedure catalog. With picks, their
 * category with the picks preselected (one simulation covers one category — the
 * first pick decides it, only same-category picks are kept). Without picks, the
 * category the user chose in the quiz (makeup has no web catalog → non-surgical).
 */
export function postOnboardingDestination(picks: readonly string[], quizCategory: OnboardingCategory | null = null): string {
  const first = picks.find((id) => categoryOfCatalogId(id) !== null);
  if (!first) return `/app/procedures/${quizCategory === 'surgical' ? 'surgical' : 'non-surgical'}`;
  const category = categoryOfCatalogId(first)!;
  const max = maxProceduresPerPreview().value;
  const sameCategory = picks.filter((id) => categoryOfCatalogId(id) === category).slice(0, max);
  return `/app/procedures/${categoryToSlug(category)}?preselect=${sameCategory.map(encodeURIComponent).join(',')}`;
}
