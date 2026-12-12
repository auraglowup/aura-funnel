'use client';

import { ArrowRight, Check, Loader2, ScanFace, ShieldCheck, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ChoiceCard } from '@/components/ui/choice-card';
import { useRouter } from '@/i18n/navigation';
import { track } from '@/lib/analytics';
import { captureAttribution } from '@/lib/attribution';
import { useOnboarding } from '@/lib/stores/onboarding';
import { useHydrated } from '@/lib/stores/persist';
import { getAnswer, type OnboardingProfile } from '@/features/onboarding/profile';
import { FunnelFrame, Placeholder } from './funnel-frame';
import { QUIZ_ICONS } from './icons';
import {
  guardQuizStep,
  isQuestion,
  nextQuizPath,
  nextQuizStep,
  optionsFor,
  progressFor,
  quizPath,
  quizStepById,
  toggleMulti,
  type QuestionStep,
  type QuizOption,
  type QuizStep,
} from './quiz';
import { StepLayout, StepTitle } from './ui';
import { useAutoAdvance } from './use-auto-advance';

/** One quiz step, rendered from src/funnel-config/quiz.json. */
export function QuizScreen({ stepId }: { stepId: string }) {
  const router = useRouter();
  const ready = useHydrated(useOnboarding);
  const step = quizStepById(stepId)!;
  const target = useOnboarding((s) => (ready ? guardQuizStep(stepId, s) : stepId));

  useEffect(() => captureAttribution(), []);
  useEffect(() => {
    if (ready && target !== stepId) router.replace(quizPath(target));
  }, [ready, target, stepId, router]);

  const visible = ready && target === stepId;
  useEffect(() => {
    if (visible) track('ob_step_viewed', { step: stepId });
  }, [visible, stepId]);

  const next = useCallback(() => {
    const profile = useOnboarding.getState();
    if (isQuestion(step)) track('ob_step_answered', { step: step.id, answer: getAnswer(profile, step.field) });
    const following = nextQuizStep(step.id);
    if (following) profile.setResumeStep(following.id);
    router.push(nextQuizPath(step.id));
  }, [router, step]);

  return (
    <FunnelFrame progress={step.type === 'transition' ? null : progressFor(stepId)}>
      <main key={stepId} className="flex flex-1 flex-col pt-4 animate-step">
        {visible ? <StepBody step={step} onNext={next} /> : <Placeholder />}
      </main>
    </FunnelFrame>
  );
}

function StepBody({ step, onNext }: { step: QuizStep; onNext: () => void }) {
  switch (step.type) {
    case 'single':
      return <SingleStep step={step} onNext={onNext} />;
    case 'multi':
      return <MultiStep step={step} onNext={onNext} />;
    case 'info':
      return <InfoStep step={step} onNext={onNext} />;
    case 'plan':
      return <PlanStep step={step} onNext={onNext} />;
    case 'transition':
      return <TransitionStep step={step} onNext={onNext} />;
  }
}

function Leading({ option }: { option: QuizOption }) {
  if (option.swatch) return <span className="size-7 rounded-full ring-1 ring-black/10" style={{ background: option.swatch }} />;
  const Icon = option.icon ? QUIZ_ICONS[option.icon] : undefined;
  return Icon ? <Icon className="size-5" /> : null;
}

function SingleStep({ step, onNext }: { step: Extract<QuestionStep, { type: 'single' }>; onNext: () => void }) {
  const t = useTranslations();
  const value = useOnboarding((s) => getAnswer(s, step.field));
  const setAnswer = useOnboarding((s) => s.setAnswer);
  const advance = useAutoAdvance(onNext);
  return (
    <StepLayout>
      <StepTitle sub={step.subtitleKey ? t(step.subtitleKey) : undefined}>{t(step.titleKey)}</StepTitle>
      <div className="flex flex-col gap-2.5" role="radiogroup" aria-label={t(step.titleKey)}>
        {step.options.map((o, i) => (
          <div key={o.id} className="animate-rise" style={{ animationDelay: `${i * 45}ms` }}>
            <ChoiceCard
              label={t(o.labelKey)}
              subtitle={o.subKey ? t(o.subKey) : undefined}
              leading={o.icon || o.swatch ? <Leading option={o} /> : undefined}
              selected={value === o.id}
              onClick={() => {
                setAnswer(step.field, o.id);
                advance();
              }}
            />
          </div>
        ))}
      </div>
    </StepLayout>
  );
}

function MultiStep({ step, onNext }: { step: Extract<QuestionStep, { type: 'multi' }>; onNext: () => void }) {
  const t = useTranslations();
  const profile = useOnboarding() as OnboardingProfile;
  const setAnswer = useOnboarding((s) => s.setAnswer);
  const options = optionsFor(step, profile);
  const raw = getAnswer(profile, step.field);
  const selected = Array.isArray(raw) ? raw : [];
  return (
    <StepLayout
      footer={
        <Button disabled={selected.length === 0} onClick={onNext}>
          {t('obContinue')}
        </Button>
      }
    >
      <StepTitle sub={step.subtitleKey ? t(step.subtitleKey) : undefined}>{t(step.titleKey)}</StepTitle>
      <div className="flex flex-col gap-2.5" role="group" aria-label={t(step.titleKey)}>
        {options.map((o, i) => (
          <div key={o.id} className="animate-rise" style={{ animationDelay: `${i * 45}ms` }}>
            <ChoiceCard
              multi
              label={t(o.labelKey)}
              subtitle={o.subKey ? t(o.subKey) : undefined}
              leading={o.icon || o.swatch ? <Leading option={o} /> : undefined}
              selected={selected.includes(o.id)}
              onClick={() => setAnswer(step.field, toggleMulti(selected, o.id, step.maxSelect))}
            />
          </div>
        ))}
      </div>
    </StepLayout>
  );
}

/** Face outline with measurement guides (stylised; not drawn from any analysis). */
export function FaceMapArt({ className = '' }: { className?: string }) {
  const dots: [number, number][] = [
    [100, 52], [72, 88], [128, 88], [100, 108], [100, 128], [82, 140], [118, 140], [100, 168], [60, 112], [140, 112],
  ];
  return (
    <svg viewBox="0 0 200 220" fill="none" aria-hidden className={className}>
      <ellipse cx="100" cy="112" rx="66" ry="88" className="stroke-primary/45" strokeWidth="1.5" strokeDasharray="4 4" />
      <line x1="100" y1="28" x2="100" y2="200" className="stroke-primary/30" strokeDasharray="2 3" />
      {[70, 108, 148].map((y) => (
        <line key={y} x1="40" y1={y} x2="160" y2={y} className="stroke-primary/25" strokeDasharray="2 3" />
      ))}
      {dots.map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r="3.2"
          className="fill-primary-strong animate-[fade-in_0.4s_ease-out_both]"
          style={{ animationDelay: `${300 + i * 110}ms` }}
        />
      ))}
    </svg>
  );
}

function InfoStep({ step, onNext }: { step: Extract<QuizStep, { type: 'info' }>; onNext: () => void }) {
  const t = useTranslations();
  return (
    <StepLayout footer={<Button onClick={onNext}>{t('webQzGotIt')}</Button>}>
      <div className="flex flex-col items-center text-center">
        <div className="relative mb-6 flex size-52 items-center justify-center rounded-full bg-[radial-gradient(circle,var(--tint),transparent_70%)]">
          {step.illustration === 'shield' ? (
            <span className="flex size-24 items-center justify-center rounded-full bg-gradient-brand text-white shadow-raised">
              <ShieldCheck className="size-11" aria-hidden />
            </span>
          ) : (
            <FaceMapArt className="h-48 w-44" />
          )}
        </div>
        <h1 className="text-[26px] leading-[1.15] font-black tracking-[-0.6px] md:text-[32px]">{t(step.titleKey)}</h1>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-ink-ob-sub">{t(step.bodyKey)}</p>
        {step.chips && (
          <ul className="mt-5 flex flex-wrap justify-center gap-2">
            {step.chips.map((k) => (
              <li key={k} className="flex items-center gap-1.5 rounded-pill bg-surface px-3 py-1.5 text-[13px] font-bold shadow-soft">
                <Check className="size-3.5 text-primary-strong" strokeWidth={3} aria-hidden />
                {t(k)}
              </li>
            ))}
          </ul>
        )}
      </div>
    </StepLayout>
  );
}

const CHECKS = ['webPlanCheck1', 'webPlanCheck2', 'webPlanCheck3'] as const;
const CHECK_MS = 750;
const SEEN_KEY = 'aura_plan_built';

/** "Building your plan" beat, once per session (Back doesn't replay it). */
function usePlanBuilder() {
  const [done, setDone] = useState(0);
  const [skip] = useState(() => {
    try {
      return sessionStorage.getItem(SEEN_KEY) === '1';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    if (skip) return;
    const id = setInterval(() => setDone((d) => Math.min(d + 1, CHECKS.length)), CHECK_MS);
    return () => clearInterval(id);
  }, [skip]);
  const finished = skip || done >= CHECKS.length;
  useEffect(() => {
    if (!finished) return;
    try {
      sessionStorage.setItem(SEEN_KEY, '1');
    } catch {
      // ignore
    }
  }, [finished]);
  return { done, finished };
}

const CATEGORY_KEY = { surgical: 'obCategorySurgical', nonsurgical: 'obCategoryNonSurgical', makeup: 'obCategoryMakeup' };
const GOAL_KEY = { event: 'obGoalEvent', long_term: 'obGoalLongTerm', curious: 'obGoalCurious' };

function PlanStep({ step, onNext }: { step: Extract<QuizStep, { type: 'plan' }>; onNext: () => void }) {
  const t = useTranslations();
  const { ageRange, category, goal, procedures } = useOnboarding();
  const builder = usePlanBuilder();

  if (!builder.finished) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 pb-16 text-center" role="status" aria-live="polite">
        <span className="flex size-16 items-center justify-center rounded-full bg-gradient-brand text-white shadow-raised">
          <Loader2 className="size-7 animate-spin" aria-hidden />
        </span>
        <h1 className="mt-5 text-[24px] font-black tracking-[-0.5px] md:text-[30px]">{t('webPlanBuilding')}</h1>
        <ul className="mt-6 flex w-full max-w-xs flex-col gap-3 text-left">
          {CHECKS.map((k, i) => (
            <li key={k} className={`flex items-center gap-3 text-[15px] font-semibold transition-opacity ${i < builder.done ? 'opacity-100' : 'opacity-40'}`}>
              <span
                className={`flex size-6 shrink-0 items-center justify-center rounded-full ${i < builder.done ? 'bg-success text-white' : 'border-2 border-ink-ob/15'}`}
                aria-hidden
              >
                {i < builder.done && <Check className="size-3.5" strokeWidth={3} />}
              </span>
              {t(k)}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const rows = [
    [t('obPlanAgeLabel'), ageRange ?? '—'],
    [t('obPlanFocusLabel'), category ? t(CATEGORY_KEY[category]) : '—'],
    [t('obPlanGoalLabel'), goal ? t(GOAL_KEY[goal]) : '—'],
  ] as const;
  return (
    <StepLayout footer={<Button onClick={onNext}>{t('obContinue')}</Button>}>
      <div className="mb-2 inline-flex items-center gap-1.5 rounded-pill bg-tint px-3 py-1 text-xs font-bold text-primary-strong">
        <Sparkles className="size-3.5" aria-hidden />
        {t('obPlanReadyLabel')}
      </div>
      <h1 className="mb-5 text-[26px] leading-[1.15] font-black tracking-[-0.6px]">{t(step.titleKey)}</h1>
      <div className="divide-y divide-border rounded-md bg-surface px-4 shadow-soft">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-3 py-3.5">
            <span className="text-sm text-ink-ob-sub">{label}</span>
            <span className="text-[15px] font-bold text-ink-ob">{value}</span>
          </div>
        ))}
      </div>
      {procedures.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-2">
          {procedures.map((id) => (
            <li key={id} className="rounded-pill border border-border bg-surface px-3.5 py-1.5 text-[13px] font-semibold">
              {t(`proc_${id}`)}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-5 flex gap-2.5 rounded-sm bg-tint p-3.5 text-[13.5px] leading-snug font-semibold text-ink">
        <ScanFace className="mt-0.5 size-4 shrink-0 text-primary-strong" aria-hidden />
        {t('webQzPlanNext')}
      </p>
    </StepLayout>
  );
}

function TransitionStep({ step, onNext }: { step: Extract<QuizStep, { type: 'transition' }>; onNext: () => void }) {
  const t = useTranslations();
  return (
    <StepLayout
      footer={
        <Button icon={<ArrowRight className="size-5" />} className="flex-row-reverse" onClick={onNext}>
          {t(step.ctaKey)}
        </Button>
      }
    >
      <div className="flex flex-1 flex-col items-center justify-center pt-6 text-center">
        <span className="flex size-20 items-center justify-center rounded-full bg-success text-white shadow-raised animate-rise">
          <Check className="size-10" strokeWidth={3} aria-hidden />
        </span>
        <h1 className="mt-6 text-[28px] leading-[1.12] font-black tracking-[-0.7px] md:text-[34px]">{t(step.titleKey)}</h1>
        <p className="mt-3 max-w-sm text-[15.5px] leading-relaxed text-ink-ob-sub">{t(step.bodyKey)}</p>
      </div>
    </StepLayout>
  );
}
