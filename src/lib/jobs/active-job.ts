/**
 * Refresh-safe job tracking (§6.6). After a 202 we remember `{kind, jobId, startedAt}`
 * in sessionStorage so a reload (or a re-opened page in the same tab) resumes polling
 * instead of losing the job. Never stores result URLs — they are short-lived (§6.6).
 */
import { POLLING } from '@/config/app';

export type JobKind = 'aesthetic' | 'procedure';

export interface ActiveJob {
  kind: JobKind;
  jobId: string;
  /** epoch ms of the POST that created the job */
  startedAt: number;
  requestId: string;
}

export const ACTIVE_JOB_KEY = 'aura_active_job_v1';

/** After this long the server-side job is surely terminal; stop resuming and let History show it. */
export const ACTIVE_JOB_MAX_AGE_MS = POLLING.intervalMs * POLLING.maxAttempts + 60_000;

type KV = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const session = (): KV | null => {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
};

export function parseActiveJob(raw: string | null, now: number): ActiveJob | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<ActiveJob>;
    if (v.kind !== 'aesthetic' && v.kind !== 'procedure') return null;
    if (typeof v.jobId !== 'string' || !v.jobId) return null;
    if (typeof v.requestId !== 'string') return null;
    if (typeof v.startedAt !== 'number' || !Number.isFinite(v.startedAt)) return null;
    if (v.startedAt > now + 60_000 || now - v.startedAt > ACTIVE_JOB_MAX_AGE_MS) return null;
    return { kind: v.kind, jobId: v.jobId, startedAt: v.startedAt, requestId: v.requestId };
  } catch {
    return null;
  }
}

export function readActiveJob(kind?: JobKind, storage: KV | null = session(), now = Date.now()): ActiveJob | null {
  if (!storage) return null;
  const job = parseActiveJob(storage.getItem(ACTIVE_JOB_KEY), now);
  if (!job) {
    storage.removeItem(ACTIVE_JOB_KEY);
    return null;
  }
  return kind && job.kind !== kind ? null : job;
}

export function saveActiveJob(job: ActiveJob, storage: KV | null = session()): void {
  try {
    storage?.setItem(ACTIVE_JOB_KEY, JSON.stringify(job));
  } catch {
    // storage full / disabled: resume just won't be available
  }
}

/** Clears the record — only if it still belongs to `jobId` when one is given. */
export function clearActiveJob(jobId?: string, storage: KV | null = session()): void {
  if (!storage) return;
  if (jobId) {
    const cur = parseActiveJob(storage.getItem(ACTIVE_JOB_KEY), Date.now());
    if (cur && cur.jobId !== jobId) return;
  }
  storage.removeItem(ACTIVE_JOB_KEY);
}

/** Polls left for a resumed job so the total budget stays ~40 × 3 s; always at least one. */
export function remainingAttempts(
  startedAt: number,
  now: number,
  { intervalMs, maxAttempts }: { intervalMs: number; maxAttempts: number } = POLLING,
): number {
  const used = Math.floor(Math.max(0, now - startedAt) / intervalMs);
  return Math.max(1, maxAttempts - used);
}
