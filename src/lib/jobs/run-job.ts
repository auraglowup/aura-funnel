/**
 * The job lifecycle (§6.6) without any UI:
 *   POST → 200 cached → GET once
 *        → 202 queued → poll every 3 s (max 40) → terminal | 408
 */
import { pollUntilDone, type PollOptions } from '@/lib/api/client';
import { isTerminalStatus } from '@/lib/api/types';

export interface StartedJob {
  id: string;
  status: string;
  cached?: boolean;
  estimatedSeconds?: number;
}

export interface JobAdapter<J extends { status: string }> {
  start: (requestId: string) => Promise<StartedJob>;
  fetch: (id: string, signal?: AbortSignal) => Promise<J>;
}

export type JobOutcome =
  | { kind: 'succeeded' }
  | { kind: 'failed'; code: string | null }
  | { kind: 'blocked'; code: string | null };

export function outcomeOf(job: { status: string; errorCode?: string | null }): JobOutcome {
  if (job.status === 'succeeded') return { kind: 'succeeded' };
  if (job.status === 'blocked') return { kind: 'blocked', code: job.errorCode ?? null };
  return { kind: 'failed', code: job.errorCode ?? null };
}

export async function startJob<J extends { status: string }>(
  adapter: JobAdapter<J>,
  requestId: string,
  hooks: { onStarted?: (s: StartedJob) => void } & PollOptions = {},
): Promise<J> {
  const { onStarted, ...poll } = hooks;
  const started = await adapter.start(requestId);
  onStarted?.(started);
  if (started.cached || isTerminalStatus(started.status)) return adapter.fetch(started.id, poll.signal);
  return pollUntilDone(() => adapter.fetch(started.id, poll.signal), poll);
}

export function resumeJob<J extends { status: string }>(
  adapter: Pick<JobAdapter<J>, 'fetch'>,
  id: string,
  poll: PollOptions = {},
): Promise<J> {
  return pollUntilDone(() => adapter.fetch(id, poll.signal), poll);
}
