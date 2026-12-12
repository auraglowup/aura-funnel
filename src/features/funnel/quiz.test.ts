import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import anglesRaw from '@/funnel-config/angles.json';
import quizRaw from '@/funnel-config/quiz.json';
import { EMPTY_PROFILE, postOnboardingDestination, type OnboardingProfile } from '@/features/onboarding/profile';
import { FIRST_QUIZ_PATH as GATE_FIRST_QUIZ_PATH } from '@/lib/gate';
import { ANGLE_IDS, angleFor, DEFAULT_ANGLE } from './angles';
import {
  AFTER_QUIZ_PATH,
  FIRST_QUIZ_PATH,
  firstUnanswered,
  guardQuizStep,
  isAnswered,
  isQuestion,
  isQuizComplete,
  nextQuizPath,
  optionsFor,
  progressFor,
  QUIZ,
  QUIZ_STEPS,
  quizConfigSchema,
  quizPath,
  quizStepById,
  stepFromSlug,
  toggleMulti,
  type QuestionStep,
} from './quiz';

const read = (p: string) => JSON.parse(readFileSync(join(__dirname, '../../..', p), 'utf8')) as Record<string, string>;
const messages = {
  en: { ...read('messages/en.json'), ...read('messages/web/en.json') },
  tr: { ...read('messages/tr.json'), ...read('messages/web/tr.json') },
};

/** Every message key the funnel config refers to. */
function configKeys(): string[] {
  const keys: string[] = [];
  const walk = (v: unknown) => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') {
      for (const [k, x] of Object.entries(v)) {
        if (typeof x === 'string' && /Key$/.test(k)) keys.push(x);
        else if (k === 'chips' && Array.isArray(x)) keys.push(...(x as string[]));
        else walk(x);
      }
    }
  };
  walk(quizRaw);
  walk(anglesRaw);
  return [...new Set(keys)];
}

const done: OnboardingProfile = {
  ...EMPTY_PROFILE,
  ageRange: '25–34',
  category: 'surgical',
  procedures: ['rhinoplasty'],
  skinTone: 'medium',
  skinType: 'combo',
  goal: 'event',
  answers: { experience: 'never', priority: ['natural', 'safety'] },
};

describe('funnel config', () => {
  it('quiz.json and angles.json are valid (schema + value checks)', () => {
    expect(QUIZ.steps.length).toBeGreaterThan(5);
    expect(ANGLE_IDS).toContain(DEFAULT_ANGLE);
  });

  it('every copy key in the config exists in en and tr', () => {
    const keys = configKeys();
    expect(keys.length).toBeGreaterThan(30);
    for (const locale of ['en', 'tr'] as const) {
      expect(keys.filter((k) => !(k in messages[locale])), locale).toEqual([]);
    }
  });

  it('rejects typed answers that the profile cannot store', () => {
    const bad = structuredClone(quizRaw) as { steps: { id: string; options?: { id: string }[] }[] };
    bad.steps.find((s) => s.id === 'age')!.options![0].id = '18-24'; // hyphen, not en-dash
    expect(quizConfigSchema.safeParse(bad).success).toBe(false);
  });

  it('gate fallback matches the first quiz step', () => {
    expect(GATE_FIRST_QUIZ_PATH).toBe(FIRST_QUIZ_PATH);
  });

  it('angles: /start → default, unknown → null', () => {
    expect(angleFor(undefined)?.id).toBe(DEFAULT_ANGLE);
    expect(angleFor('nose')?.id).toBe('nose');
    expect(angleFor('evil')).toBeNull();
  });
});

describe('quiz engine', () => {
  it('slugs round-trip and the last step leads to the photo guide', () => {
    for (const s of QUIZ_STEPS) expect(stepFromSlug(quizPath(s.id).slice('/quiz/'.length))?.id).toBe(s.id);
    expect(nextQuizPath(QUIZ_STEPS[QUIZ_STEPS.length - 1].id)).toBe(AFTER_QUIZ_PATH);
    expect(nextQuizPath('age')).toBe(quizPath(QUIZ_STEPS[1].id));
    expect(progressFor('age')).toEqual({ index: 1, total: QUIZ_STEPS.length });
  });

  it('procedure options follow the chosen category', () => {
    const step = quizStepById('procedures') as QuestionStep;
    expect(optionsFor(step, EMPTY_PROFILE)).toEqual([]);
    expect(optionsFor(step, { ...EMPTY_PROFILE, category: 'nonsurgical' }).map((o) => o.id)).toContain('botox');
    expect(isAnswered(step, { ...EMPTY_PROFILE, category: 'nonsurgical', procedures: ['rhinoplasty'] })).toBe(false);
  });

  it('multi answers respect maxSelect', () => {
    const step = quizStepById('priority') as QuestionStep;
    expect(isAnswered(step, { ...done, answers: { ...done.answers, priority: ['natural', 'safety', 'budget'] } })).toBe(false);
    expect(toggleMulti(['a', 'b'], 'c', 2)).toEqual(['b', 'c']);
    expect(toggleMulti(['a', 'b'], 'a', 2)).toEqual(['b']);
  });

  it('deep links cannot skip unanswered questions; info steps need no answer', () => {
    expect(guardQuizStep('goal', EMPTY_PROFILE)).toBe('age');
    expect(guardQuizStep('goal', { ...done, goal: null })).toBe('goal');
    expect(guardQuizStep('ready', { ...done, skinType: null })).toBe('skin_type');
    expect(firstUnanswered(done)).toBeNull();
    expect(isQuizComplete(done)).toBe(true);
    expect(QUIZ_STEPS.filter((s) => !isQuestion(s)).every((s) => isAnswered(s, EMPTY_PROFILE))).toBe(true);
  });
});

describe('postOnboardingDestination', () => {
  it('sends picks to their catalog with the same-category picks preselected', () => {
    expect(postOnboardingDestination(['lip_filler', 'nose_reshaping'])).toMatch(/^\/app\/procedures\/non-surgical\?preselect=lip_filler$/);
  });
  it('without picks uses the quiz category (makeup → non-surgical)', () => {
    expect(postOnboardingDestination([], 'surgical')).toBe('/app/procedures/surgical');
    expect(postOnboardingDestination([], 'makeup')).toBe('/app/procedures/non-surgical');
  });
});
