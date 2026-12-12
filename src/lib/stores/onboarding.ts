'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import angles from '@/funnel-config/angles.json';
import {
  CATEGORIES,
  EMPTY_PROFILE,
  INTEREST_TAGS,
  isTypedSingleField,
  TYPED_FIELDS,
  type AnswerValue,
  type OnboardingProfile,
} from '@/features/onboarding/profile';
import { freeFieldOptions, quizStepById } from '@/features/funnel/quiz';
import { categoryOfCatalogId } from '@/lib/api/catalog-mapping';
import { rawJsonStorage } from './persist';

const oneOf = <T extends string>(list: readonly T[], v: unknown): T | null =>
  typeof v === 'string' && (list as readonly string[]).includes(v) ? (v as T) : null;

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

const FREE_FIELDS = freeFieldOptions();
const ANGLES = Object.keys(angles.angles);

function sanitizeAnswers(raw: unknown): Record<string, AnswerValue> {
  const out: Record<string, AnswerValue> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const allowed = FREE_FIELDS.get(k);
    if (!allowed) continue;
    if (typeof v === 'string' && allowed.has(v)) out[k] = v;
    else if (Array.isArray(v)) {
      const xs = [...new Set(strings(v).filter((x) => allowed.has(x)))];
      if (xs.length) out[k] = xs;
    }
  }
  return out;
}

/** Validate whatever is in storage (mobile export, older web build, tampering). */
export function sanitizeProfile(raw: unknown): OnboardingProfile {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const category = oneOf(CATEGORIES, r.category);
  return {
    ageRange: oneOf(TYPED_FIELDS.ageRange, r.ageRange),
    skinTone: oneOf(TYPED_FIELDS.skinTone, r.skinTone),
    skinType: oneOf(TYPED_FIELDS.skinType, r.skinType),
    category,
    procedures: category ? [...new Set(strings(r.procedures).filter((p) => INTEREST_TAGS[category].includes(p)))] : [],
    goal: oneOf(TYPED_FIELDS.goal, r.goal),
    answers: sanitizeAnswers(r.answers),
    angle: oneOf(ANGLES, r.angle),
    selfieBlobKey: typeof r.selfieBlobKey === 'string' ? r.selfieBlobKey : null,
    faceHarmonyPicks: [...new Set(strings(r.faceHarmonyPicks).filter((id) => categoryOfCatalogId(id) !== null))],
    resumeStep: typeof r.resumeStep === 'string' && quizStepById(r.resumeStep) ? r.resumeStep : null,
    completed: r.completed === true,
  };
}

interface OnboardingState extends OnboardingProfile {
  /** Write a quiz/micro answer. Invalid values are dropped by sanitizeProfile. Changing the category clears procedure picks (§8.2). */
  setAnswer: (field: string, value: AnswerValue) => void;
  setAngle: (angle: string) => void;
  setSelfieBlobKey: (key: string | null) => void;
  setFaceHarmonyPicks: (catalogIds: string[]) => void;
  setResumeStep: (stepId: string) => void;
  complete: () => void;
  reset: () => void;
}

export const useOnboarding = create<OnboardingState>()(
  persist(
    (set) => ({
      ...EMPTY_PROFILE,
      setAnswer: (field, value) =>
        set((s) => {
          let patch: Partial<OnboardingProfile>;
          if (field === 'procedures') patch = { procedures: [...(Array.isArray(value) ? value : [value])] };
          else if (isTypedSingleField(field)) {
            patch = { [field]: typeof value === 'string' ? value : null } as Partial<OnboardingProfile>;
            if (field === 'category' && s.category !== value) patch.procedures = [];
          } else patch = { answers: { ...s.answers, [field]: value } };
          // Keep only valid values (same rules as storage).
          const clean = sanitizeProfile({ ...s, ...patch });
          return {
            ageRange: clean.ageRange,
            skinTone: clean.skinTone,
            skinType: clean.skinType,
            category: clean.category,
            procedures: clean.procedures,
            goal: clean.goal,
            answers: clean.answers,
          };
        }),
      setAngle: (angle) => set((s) => ({ angle: sanitizeProfile({ angle }).angle ?? s.angle })),
      setSelfieBlobKey: (selfieBlobKey) => set({ selfieBlobKey }),
      setFaceHarmonyPicks: (ids) =>
        set({ faceHarmonyPicks: [...new Set(ids.filter((id) => categoryOfCatalogId(id) !== null))] }),
      setResumeStep: (resumeStep) => set({ resumeStep }),
      complete: () => set({ completed: true }),
      reset: () => set({ ...EMPTY_PROFILE }),
    }),
    {
      name: 'aura_onboarding_profile_v1',
      storage: rawJsonStorage<OnboardingProfile>(),
      partialize: (s): OnboardingProfile => sanitizeProfile(s),
      merge: (persisted, current) => ({ ...current, ...sanitizeProfile(persisted) }),
    },
  ),
);
