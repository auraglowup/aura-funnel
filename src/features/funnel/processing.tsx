'use client';

import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import { track } from '@/lib/analytics';
import { useOnboarding } from '@/lib/stores/onboarding';
import { FunnelFrame, Placeholder } from './funnel-frame';
import { QUIZ, type MicroQuestion } from './quiz';
import { readScan, saveScan } from './scan-store';
import { AFTER_PROCESSING_PATH } from './email';
import { useFunnelGuard } from './use-funnel-guard';

const STAGES = ['webPrStage1', 'webPrStage2', 'webPrStage3', 'webPrStage4'] as const;
const STAGE_MS = 2000;
const TICK_MS = 50;

/**
 * "Preparing your results" (sima /processing): staged bars with 2–3 micro-questions
 * from the quiz config. The bars pause while a question is open. Runs once per scan.
 */
export function Processing() {
  const t = useTranslations();
  const router = useRouter();
  const { ok, scan } = useFunnelGuard('scanned');
  const setAnswer = useOnboarding((s) => s.setAnswer);
  const [elapsed, setElapsed] = useState(0);
  const [question, setQuestion] = useState<MicroQuestion | null>(null);
  const asked = useRef(new Set<string>());
  const finished = useRef(false);

  const total = STAGES.length * STAGE_MS;
  const stage = Math.min(Math.floor(elapsed / STAGE_MS), STAGES.length);

  useEffect(() => {
    if (!ok) return;
    if (scan?.processed) {
      router.replace(AFTER_PROCESSING_PATH);
      return;
    }
    track('ob_step_viewed', { step: 'processing' });
  }, [ok, scan, router]);

  // Open a micro-question when its stage starts.
  useEffect(() => {
    if (!ok || question) return;
    const q = QUIZ.micro.find((m) => m.atStage === stage && !asked.current.has(m.id));
    if (q && elapsed > stage * STAGE_MS + 300) {
      asked.current.add(q.id);
      setQuestion(q);
    }
  }, [ok, stage, elapsed, question]);

  // Advance by real time (timers are throttled in background tabs); a long gap counts as one tick.
  const last = useRef<number | null>(null);
  useEffect(() => {
    if (!ok || scan?.processed || question || elapsed >= total) {
      last.current = null;
      return;
    }
    const id = setTimeout(() => {
      const now = performance.now();
      const delta = last.current === null ? TICK_MS : Math.min(now - last.current, 250);
      last.current = now;
      setElapsed((e) => Math.min(e + delta, total));
    }, TICK_MS);
    return () => clearTimeout(id);
  }, [ok, scan, question, elapsed, total]);

  useEffect(() => {
    if (elapsed < total || finished.current) return;
    finished.current = true;
    const current = readScan();
    if (current) saveScan({ ...current, processed: true });
    const id = setTimeout(() => router.replace(AFTER_PROCESSING_PATH), 500);
    return () => clearTimeout(id);
  }, [elapsed, total, router]);

  const answer = (q: MicroQuestion, optionId: string) => {
    setAnswer(q.id, optionId);
    track('ob_step_answered', { step: `micro_${q.id}`, answer: optionId });
    setQuestion(null);
  };

  const pct = Math.round((elapsed / total) * 100);
  return (
    <FunnelFrame back={false}>
      <main className="flex flex-1 flex-col px-6 pt-8 pb-10 animate-step">
        {!ok || scan?.processed ? (
          <Placeholder />
        ) : (
          <>
            <div className="text-center">
              <p className="text-[56px] leading-none font-black tracking-[-2px] text-primary-strong tabular-nums" aria-hidden>
                {pct}%
              </p>
              <h1 className="mt-3 text-[24px] leading-tight font-black tracking-[-0.5px] md:text-[30px]">{t('webPrTitle')}</h1>
            </div>
            <ul className="mx-auto mt-8 flex w-full max-w-sm flex-col gap-4" role="status" aria-live="polite">
              {STAGES.map((k, i) => {
                const fill = Math.max(0, Math.min(1, (elapsed - i * STAGE_MS) / STAGE_MS));
                const done = fill >= 1;
                return (
                  <li key={k}>
                    <div className="mb-1.5 flex items-center justify-between text-[14.5px] font-bold">
                      <span className={fill > 0 ? 'text-ink-ob' : 'text-ink-ob/40'}>{t(k)}</span>
                      {done ? (
                        <span className="flex size-5 items-center justify-center rounded-full bg-success text-white">
                          <Check className="size-3" strokeWidth={3.5} aria-hidden />
                        </span>
                      ) : (
                        <span className="text-[12.5px] text-ink-ob-sub tabular-nums">{Math.round(fill * 100)}%</span>
                      )}
                    </div>
                    <div className="h-2 overflow-hidden rounded-pill bg-ink-ob/[0.07]">
                      <div className="h-full rounded-pill bg-gradient-to-r from-primary to-primary-strong" style={{ width: `${fill * 100}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </main>

      {question && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink/40 backdrop-blur-[2px] animate-[fade-in_0.2s_ease-out] md:items-center">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="micro-q"
            className="w-full max-w-md rounded-t-[28px] bg-surface px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-card animate-slide-up md:rounded-[28px]"
          >
            <p className="text-[12px] font-extrabold tracking-wider text-primary-strong uppercase">{t('webPrQuestionEyebrow')}</p>
            <h2 id="micro-q" className="mt-1.5 text-[20px] leading-snug font-black tracking-[-0.3px]">
              {t(question.titleKey)}
            </h2>
            <div className="mt-4 flex flex-col gap-2">
              {question.options.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => answer(question, o.id)}
                  className="min-h-[52px] rounded-[16px] border-[1.5px] border-ink-ob/[0.08] bg-canvas px-4 text-left text-[15px] font-bold hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-strong"
                >
                  {t(o.labelKey)}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </FunnelFrame>
  );
}
