'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { decidedValue, DECISIONS } from '@/config/pending-decisions';
import { needsPaywallBeforeGenerate } from '@/features/credits/credit-state';
import { useRefreshCredits } from '@/features/credits/use-credits';
import { useOpenPaywall } from '@/features/paywall/paywall-host';
import { useRouter } from '@/i18n/navigation';
import { track, type AnalyticsProps } from '@/lib/analytics';
import { generationErrorAction, GENERIC_ERROR_KEY } from '@/lib/api/errors';
import { ApiError } from '@/lib/api/types';
import {
  clearActiveJob,
  readActiveJob,
  remainingAttempts,
  saveActiveJob,
  type ActiveJob,
  type JobKind,
} from '@/lib/jobs/active-job';
import { createJobLock, LOCK_HEARTBEAT_MS, type JobLock } from '@/lib/jobs/job-lock';
import { isTransientError, requestIdFor, type AttemptMemo } from '@/lib/jobs/request-id';
import { outcomeOf, resumeJob, startJob, type JobAdapter } from '@/lib/jobs/run-job';
import { visibilityAwareSleep } from '@/lib/jobs/sleep';
import { captureException } from '@/lib/monitoring';

export interface UiMessage {
  key: string;
  values?: Record<string, number>;
}

export type GenerationState =
  | { phase: 'idle' }
  | { phase: 'preparing' }
  | { phase: 'running'; estimatedSeconds: number }
  | { phase: 'error'; message: UiMessage; retryable: boolean };

export const HISTORY_QUERY_KEY = ['history'] as const;

const PREVIEW_REQUIRES_PRO = decidedValue(DECISIONS.previewRequiresPro) === true;
/** Previews are Pro-only on the web → the hard paywall; otherwise the credits paywall. */
const PAYWALL_SOURCE = PREVIEW_REQUIRES_PRO ? 'preview' : 'credits';

const DEFAULT_ESTIMATE: Record<JobKind, number> = { procedure: 45, aesthetic: 30 };
const RESULT_PATH: Record<JobKind, (id: string) => string> = {
  procedure: (id) => `/app/procedures/result/${encodeURIComponent(id)}`,
  // Glow Guide is app-only on the web; a stray resumed look job lands on the studio.
  aesthetic: () => '/app',
};

type Job = { status: string; errorCode?: string | null };

export interface GenerationRequest<J extends Job> {
  /** Same parameters + same photo ⇒ same fingerprint ⇒ requestId may be reused on retry. */
  fingerprint: string;
  adapter: JobAdapter<J>;
  analytics?: AnalyticsProps;
}

/**
 * Generation flow shared by procedures and Glow Guide (§6.5, §6.6):
 * refresh credits → pre-flight paywall → cross-tab lock → POST (requestId) →
 * poll (visibility-aware, refresh-safe) → refresh credits → replace with the result.
 */
export function useGeneration<J extends Job>({
  kind,
  fetchJob,
  maxProcedures,
}: {
  kind: JobKind;
  fetchJob: (id: string, signal?: AbortSignal) => Promise<J>;
  maxProcedures?: number;
}) {
  const router = useRouter();
  const qc = useQueryClient();
  const openPaywall = useOpenPaywall();
  const refreshCredits = useRefreshCredits();

  const [state, setState] = useState<GenerationState>({ phase: 'idle' });
  const [lockedByOther, setLockedByOther] = useState(false);
  const lockRef = useRef<JobLock | null>(null);
  const memo = useRef<AttemptMemo | null>(null);
  /** Request props (ids, intensity, style) repeated on the outcome events. */
  const analyticsRef = useRef<AnalyticsProps>({});
  const busy = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const fetchRef = useRef(fetchJob);
  fetchRef.current = fetchJob;

  useEffect(() => {
    const lock = createJobLock();
    lockRef.current = lock;
    const update = () => setLockedByOther(lock.heldByOther());
    update();
    const unsub = lock.subscribe(update);
    const id = setInterval(update, LOCK_HEARTBEAT_MS);
    return () => {
      unsub();
      clearInterval(id);
      abortRef.current?.abort();
    };
  }, []);

  const fail = useCallback((message: UiMessage, retryable: boolean) => {
    setState({ phase: 'error', message, retryable });
  }, []);

  /** Shared tail for start and resume: poll under the lock, then route or explain. */
  const follow = useCallback(
    async (work: (signal: AbortSignal, onId: (id: string) => void) => Promise<J>, startedMs: number) => {
      const lock = lockRef.current;
      const ctl = new AbortController();
      abortRef.current = ctl;
      const hb = setInterval(() => lock?.heartbeat(), LOCK_HEARTBEAT_MS);
      let jobId: string | null = null;
      try {
        const job = await work(ctl.signal, (id) => (jobId = id));
        if (jobId) clearActiveJob(jobId);
        const outcome = outcomeOf(job);
        const duration_ms = Date.now() - startedMs;
        if (outcome.kind === 'succeeded' && jobId) {
          track('generation_succeeded', { kind, ...analyticsRef.current, duration_ms });
          await refreshCredits();
          void qc.invalidateQueries({ queryKey: HISTORY_QUERY_KEY });
          await new Promise((r) => setTimeout(r, 280));
          router.replace(RESULT_PATH[kind](jobId));
          return;
        }
        track('generation_failed', { kind, ...analyticsRef.current, error_code: outcome.kind === 'succeeded' ? null : outcome.code, duration_ms });
        if (outcome.kind === 'blocked') return fail({ key: 'webJobBlocked' }, false);
        const action = generationErrorAction(outcome.kind === 'failed' ? outcome.code : null, kind, maxProcedures);
        if (action.kind === 'paywall') {
          setState({ phase: 'idle' });
          openPaywall(PAYWALL_SOURCE);
          return;
        }
        fail({ key: action.key, values: action.values }, action.retryable);
      } catch (e) {
        if (ctl.signal.aborted) return; // page left; the job stays resumable from sessionStorage
        const code = e instanceof ApiError ? e.code : undefined;
        track('generation_failed', {
          kind,
          ...analyticsRef.current,
          error_code: code ?? (e instanceof ApiError ? `HTTP ${e.status}` : 'network'),
          duration_ms: Date.now() - startedMs,
        });
        if (e instanceof ApiError && e.status === 408) {
          if (jobId) clearActiveJob(jobId); // may still finish → History (§6.6)
          return fail({ key: 'webJobTimeout' }, false);
        }
        if (jobId === null && isTransientError(e) && memo.current) memo.current = { ...memo.current, reusable: true };
        if (isTransientError(e)) return fail({ key: 'fhErrNetwork' }, true); // a saved job resumes on retry
        if (e instanceof ApiError) {
          const action = generationErrorAction(code, kind, maxProcedures);
          if (action.kind === 'paywall') {
            setState({ phase: 'idle' });
            openPaywall(PAYWALL_SOURCE);
            return;
          }
          return fail({ key: action.key, values: action.values }, action.retryable);
        }
        captureException(e, { feature: kind });
        fail({ key: GENERIC_ERROR_KEY }, true);
      } finally {
        clearInterval(hb);
        lock?.release();
        if (abortRef.current === ctl) abortRef.current = null;
      }
    },
    [fail, kind, maxProcedures, openPaywall, qc, refreshCredits, router],
  );

  const resume = useCallback(
    async (active: ActiveJob) => {
      if (lockRef.current && !lockRef.current.acquire()) return fail({ key: 'aeErrConcurrent' }, true);
      setState({ phase: 'running', estimatedSeconds: DEFAULT_ESTIMATE[kind] });
      await follow(
        (signal, onId) => {
          onId(active.jobId);
          return resumeJob({ fetch: (id, s) => fetchRef.current(id, s) }, active.jobId, {
            signal,
            sleep: visibilityAwareSleep,
            maxAttempts: remainingAttempts(active.startedAt, Date.now()),
          });
        },
        active.startedAt,
      );
    },
    [fail, follow, kind],
  );

  // Refresh-safe: pick up a job this tab started before a reload (§6.6).
  useEffect(() => {
    const t = setTimeout(() => {
      const active = readActiveJob(kind);
      if (!active || busy.current) return;
      busy.current = true;
      void resume(active).finally(() => (busy.current = false));
    }, 0);
    return () => clearTimeout(t);
  }, [kind, resume]);

  const run = useCallback(
    async (req: GenerationRequest<J>) => {
      if (busy.current) return; // double click
      busy.current = true;
      try {
        const active = readActiveJob(kind);
        if (active) return await resume(active);
        if (lockRef.current?.heldByOther()) return fail({ key: 'aeErrConcurrent' }, true);

        setState({ phase: 'preparing' });
        const credits = await refreshCredits();
        if (needsPaywallBeforeGenerate(credits, PREVIEW_REQUIRES_PRO)) {
          setState({ phase: 'idle' });
          openPaywall(PAYWALL_SOURCE);
          return;
        }
        if (lockRef.current && !lockRef.current.acquire()) return fail({ key: 'aeErrConcurrent' }, true);

        memo.current = requestIdFor(memo.current, req.fingerprint);
        const { requestId } = memo.current;
        const startedMs = Date.now();
        setState({ phase: 'running', estimatedSeconds: DEFAULT_ESTIMATE[kind] });
        analyticsRef.current = req.analytics ?? {};
        track('generation_started', { kind, ...analyticsRef.current });

        await follow(
          (signal, onId) =>
            startJob(req.adapter, requestId, {
              signal,
              sleep: visibilityAwareSleep,
              onStarted: (s) => {
                onId(s.id);
                if (!s.cached) saveActiveJob({ kind, jobId: s.id, startedAt: startedMs, requestId });
                if (s.estimatedSeconds) setState({ phase: 'running', estimatedSeconds: s.estimatedSeconds });
              },
            }),
          startedMs,
        );
      } finally {
        busy.current = false;
      }
    },
    [fail, follow, kind, openPaywall, refreshCredits, resume],
  );

  const dismissError = useCallback(() => setState({ phase: 'idle' }), []);

  return {
    state,
    run,
    dismissError,
    /** Another tab is generating right now (CONCURRENT_LIMIT across tabs). */
    lockedByOther,
    busy: state.phase === 'preparing' || state.phase === 'running',
  };
}
