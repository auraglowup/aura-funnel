/**
 * Config-driven quiz engine (pure; the pages and the store use it).
 * Steps come from src/funnel-config/quiz.json and are validated here at load, so
 * a broken config fails the build/tests instead of the funnel.
 */
import { z } from 'zod';
import raw from '@/funnel-config/quiz.json';
import {
  getAnswer,
  INTEREST_TAGS,
  isTypedSingleField,
  TYPED_FIELDS,
  type OnboardingCategory,
  type OnboardingProfile,
} from '@/features/onboarding/profile';

const optionSchema = z.object({
  id: z.string().min(1),
  labelKey: z.string().min(1),
  subKey: z.string().optional(),
  icon: z.string().optional(),
  swatch: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
});
export type QuizOption = z.infer<typeof optionSchema>;

const id = z.string().regex(/^[a-z0-9_]+$/);
const stepSchema = z.discriminatedUnion('type', [
  z.object({
    id,
    type: z.literal('single'),
    field: z.string().min(1),
    titleKey: z.string(),
    subtitleKey: z.string().optional(),
    options: z.array(optionSchema).min(2),
  }),
  z.object({
    id,
    type: z.literal('multi'),
    field: z.string().min(1),
    titleKey: z.string(),
    subtitleKey: z.string().optional(),
    maxSelect: z.number().int().positive().optional(),
    options: z.array(optionSchema).min(2).optional(),
    /** Options depend on an earlier single answer (e.g. procedures by category). */
    optionsBy: z.string().optional(),
    groups: z.record(z.array(optionSchema).min(1)).optional(),
  }),
  z.object({
    id,
    type: z.literal('info'),
    titleKey: z.string(),
    bodyKey: z.string(),
    illustration: z.enum(['face_map', 'shield']).optional(),
    chips: z.array(z.string()).optional(),
  }),
  z.object({ id, type: z.literal('plan'), titleKey: z.string() }),
  z.object({ id, type: z.literal('transition'), titleKey: z.string(), bodyKey: z.string(), ctaKey: z.string() }),
]);
export type QuizStep = z.infer<typeof stepSchema>;
export type QuestionStep = Extract<QuizStep, { type: 'single' | 'multi' }>;

const microSchema = z.object({
  id,
  atStage: z.number().int().nonnegative(),
  titleKey: z.string(),
  options: z.array(optionSchema).min(2),
});
export type MicroQuestion = z.infer<typeof microSchema>;

export const quizConfigSchema = z
  .object({ steps: z.array(stepSchema).min(1), micro: z.array(microSchema) })
  .superRefine((c, ctx) => {
    const ids = c.steps.map((s) => s.id);
    if (new Set(ids).size !== ids.length) ctx.addIssue({ code: 'custom', message: 'duplicate step id' });
    for (const s of c.steps) {
      if (s.type === 'multi' && !s.options && !(s.optionsBy && s.groups)) {
        ctx.addIssue({ code: 'custom', message: `${s.id}: needs options or optionsBy + groups` });
      }
      if (s.type === 'single' && isTypedSingleField(s.field)) {
        const allowed = TYPED_FIELDS[s.field] as readonly string[];
        const bad = s.options.filter((o) => !allowed.includes(o.id)).map((o) => o.id);
        if (bad.length) ctx.addIssue({ code: 'custom', message: `${s.id}: unknown ${s.field} values ${bad.join(',')}` });
      }
      if (s.type === 'multi' && s.field === 'procedures' && s.groups) {
        for (const [cat, opts] of Object.entries(s.groups)) {
          const allowed = INTEREST_TAGS[cat as OnboardingCategory] ?? [];
          if (opts.some((o) => !allowed.includes(o.id))) ctx.addIssue({ code: 'custom', message: `${s.id}: bad ${cat} options` });
        }
      }
    }
  });

export type QuizConfig = z.infer<typeof quizConfigSchema>;
export const QUIZ: QuizConfig = quizConfigSchema.parse(raw);
export const QUIZ_STEPS: readonly QuizStep[] = QUIZ.steps;

export const isQuestion = (s: QuizStep): s is QuestionStep => s.type === 'single' || s.type === 'multi';

export const quizStepById = (stepId: string | null | undefined, steps: readonly QuizStep[] = QUIZ_STEPS) =>
  steps.find((s) => s.id === stepId) ?? null;

export const quizSlug = (stepId: string) => stepId.replace(/_/g, '-');
export const quizPath = (stepId: string) => `/quiz/${quizSlug(stepId)}`;
export const stepFromSlug = (slug: string, steps: readonly QuizStep[] = QUIZ_STEPS) =>
  steps.find((s) => quizSlug(s.id) === slug) ?? null;

/** Path after the last quiz step. */
export const AFTER_QUIZ_PATH = '/photo-guide';
export const FIRST_QUIZ_PATH = quizPath(QUIZ_STEPS[0].id);

export function nextQuizStep(stepId: string, steps: readonly QuizStep[] = QUIZ_STEPS): QuizStep | null {
  const i = steps.findIndex((s) => s.id === stepId);
  return i >= 0 && i < steps.length - 1 ? steps[i + 1] : null;
}

export function nextQuizPath(stepId: string, steps: readonly QuizStep[] = QUIZ_STEPS): string {
  const next = nextQuizStep(stepId, steps);
  return next ? quizPath(next.id) : AFTER_QUIZ_PATH;
}

export function progressFor(stepId: string, steps: readonly QuizStep[] = QUIZ_STEPS): { index: number; total: number } {
  const i = steps.findIndex((s) => s.id === stepId);
  return { index: Math.max(i, 0) + 1, total: steps.length };
}

/** Options for a question, resolving `optionsBy` against the profile. */
export function optionsFor(step: QuestionStep, p: OnboardingProfile): readonly QuizOption[] {
  if (step.type === 'multi' && step.optionsBy && step.groups) {
    const key = getAnswer(p, step.optionsBy);
    return typeof key === 'string' ? (step.groups[key] ?? []) : [];
  }
  return step.options ?? [];
}

export function isAnswered(step: QuizStep, p: OnboardingProfile): boolean {
  if (!isQuestion(step)) return true;
  const ids = optionsFor(step, p).map((o) => o.id);
  const v = getAnswer(p, step.field);
  if (step.type === 'single') return typeof v === 'string' && ids.includes(v);
  return Array.isArray(v) && v.length > 0 && v.every((x) => ids.includes(x)) && v.length <= (step.maxSelect ?? Infinity);
}

/** First question (at or before `stepId`, or anywhere if null) that still needs an answer. */
export function firstUnanswered(p: OnboardingProfile, upTo: string | null = null, steps: readonly QuizStep[] = QUIZ_STEPS): QuizStep | null {
  const end = upTo === null ? steps.length : steps.findIndex((s) => s.id === upTo);
  for (let i = 0; i < (end < 0 ? steps.length : end); i++) if (!isAnswered(steps[i], p)) return steps[i];
  return null;
}

/** Deep links can't skip required questions: the step to show instead of `stepId`. */
export function guardQuizStep(stepId: string, p: OnboardingProfile, steps: readonly QuizStep[] = QUIZ_STEPS): string {
  return firstUnanswered(p, stepId, steps)?.id ?? stepId;
}

export const isQuizComplete = (p: OnboardingProfile, steps: readonly QuizStep[] = QUIZ_STEPS) =>
  firstUnanswered(p, null, steps) === null;

/** Multi-select toggle with the step's cap (oldest pick drops out, like sima). */
export function toggleMulti(selected: readonly string[], optionId: string, max = Infinity): string[] {
  if (selected.includes(optionId)) return selected.filter((x) => x !== optionId);
  const next = [...selected, optionId];
  return next.length > max ? next.slice(next.length - max) : next;
}

/** Fields the config may write to `answers` (non-typed quiz fields + micro-questions), with their allowed values. */
export function freeFieldOptions(config: QuizConfig = QUIZ): Map<string, Set<string>> {
  const m = new Map<string, Set<string>>();
  for (const s of config.steps) {
    if (isQuestion(s) && s.field !== 'procedures' && !isTypedSingleField(s.field)) {
      m.set(s.field, new Set((s.options ?? []).map((o) => o.id)));
    }
  }
  for (const q of config.micro) m.set(q.id, new Set(q.options.map((o) => o.id)));
  return m;
}
