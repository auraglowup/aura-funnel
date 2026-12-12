import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api/types';
import {
  ACTIVE_JOB_KEY,
  ACTIVE_JOB_MAX_AGE_MS,
  clearActiveJob,
  parseActiveJob,
  readActiveJob,
  remainingAttempts,
  saveActiveJob,
  type ActiveJob,
} from './active-job';
import { createJobLock, isLockedByOther, JOB_LOCK_KEY, LOCK_TTL_MS } from './job-lock';
import { fingerprintOf, isTransientError, requestIdFor } from './request-id';
import { outcomeOf, resumeJob, startJob } from './run-job';

function memStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    raw: m,
  };
}

const job = (over: Partial<ActiveJob> = {}): ActiveJob => ({
  kind: 'procedure',
  jobId: 'p1',
  startedAt: 1_000_000,
  requestId: 'r1',
  ...over,
});

describe('active job (refresh-safe polling)', () => {
  it('round-trips and filters by kind', () => {
    const s = memStorage();
    saveActiveJob(job(), s);
    expect(readActiveJob('procedure', s, 1_000_500)).toEqual(job());
    expect(readActiveJob('aesthetic', s, 1_000_500)).toBeNull();
  });

  it('drops malformed, future and expired records', () => {
    expect(parseActiveJob('nope', 0)).toBeNull();
    expect(parseActiveJob(JSON.stringify({ ...job(), kind: 'x' }), 1_000_000)).toBeNull();
    expect(parseActiveJob(JSON.stringify(job()), 1_000_000 + ACTIVE_JOB_MAX_AGE_MS + 1)).toBeNull();
    expect(parseActiveJob(JSON.stringify(job({ startedAt: 9e12 })), 1_000_000)).toBeNull();
    const s = memStorage();
    s.setItem(ACTIVE_JOB_KEY, '{bad');
    expect(readActiveJob(undefined, s, 0)).toBeNull();
    expect(s.raw.has(ACTIVE_JOB_KEY)).toBe(false);
  });

  it('clear only removes the matching job when an id is given', () => {
    const s = memStorage();
    saveActiveJob(job({ startedAt: Date.now() }), s);
    clearActiveJob('other', s);
    expect(s.raw.has(ACTIVE_JOB_KEY)).toBe(true);
    clearActiveJob('p1', s);
    expect(s.raw.has(ACTIVE_JOB_KEY)).toBe(false);
  });

  it('remaining attempts keep the 40 × 3 s budget and never reach zero', () => {
    const opts = { intervalMs: 3000, maxAttempts: 40 };
    expect(remainingAttempts(0, 0, opts)).toBe(40);
    expect(remainingAttempts(0, 30_000, opts)).toBe(30);
    expect(remainingAttempts(0, 500_000, opts)).toBe(1);
    expect(remainingAttempts(10_000, 0, opts)).toBe(40); // clock skew
  });
});

describe('cross-tab job lock', () => {
  it('blocks a second tab until released or expired', () => {
    const storage = memStorage();
    let now = 0;
    const a = createJobLock({ storage, owner: 'A', now: () => now, channel: null });
    const b = createJobLock({ storage, owner: 'B', now: () => now, channel: null });
    expect(a.acquire()).toBe(true);
    expect(b.heldByOther()).toBe(true);
    expect(b.acquire()).toBe(false);
    a.release();
    expect(b.acquire()).toBe(true);
    // B's tab dies: the lock expires after the TTL.
    now += LOCK_TTL_MS + 1;
    expect(a.acquire()).toBe(true);
  });

  it('heartbeat extends only the owner’s lock and the same tab can re-acquire', () => {
    const storage = memStorage();
    let now = 0;
    const a = createJobLock({ storage, owner: 'A', now: () => now, channel: null });
    const b = createJobLock({ storage, owner: 'B', now: () => now, channel: null });
    a.acquire();
    now += LOCK_TTL_MS - 1000;
    a.heartbeat();
    b.heartbeat();
    now += 5000;
    expect(b.heldByOther()).toBe(true);
    expect(a.acquire()).toBe(true); // reload of the same tab
    expect(JSON.parse(storage.getItem(JOB_LOCK_KEY)!).owner).toBe('A');
  });

  it('broadcasts lock changes', () => {
    const postMessage = vi.fn();
    const lock = createJobLock({
      storage: memStorage(),
      owner: 'A',
      channel: { postMessage, addEventListener: vi.fn(), removeEventListener: vi.fn() },
    });
    lock.acquire();
    lock.release();
    expect(postMessage).toHaveBeenCalledTimes(2);
  });

  it('isLockedByOther ignores own and expired locks', () => {
    expect(isLockedByOther(null, 'A', 0)).toBe(false);
    expect(isLockedByOther({ owner: 'A', expiresAt: 10 }, 'A', 0)).toBe(false);
    expect(isLockedByOther({ owner: 'B', expiresAt: 10 }, 'A', 11)).toBe(false);
    expect(isLockedByOther({ owner: 'B', expiresAt: 10 }, 'A', 5)).toBe(true);
  });
});

describe('requestId idempotency', () => {
  let n = 0;
  const gen = () => `id${++n}`;

  it('reuses the id only for the same attempt after a transient failure', () => {
    const first = requestIdFor(null, 'f', gen);
    expect(requestIdFor(first, 'f', gen).requestId).not.toBe(first.requestId); // not marked reusable
    const failed = { ...first, reusable: true };
    const retry = requestIdFor(failed, 'f', gen);
    expect(retry.requestId).toBe(first.requestId);
    expect(retry.reusable).toBe(false);
    expect(requestIdFor(failed, 'other', gen).requestId).not.toBe(first.requestId);
  });

  it('classifies transient errors', () => {
    expect(isTransientError(new TypeError('Failed to fetch'))).toBe(true);
    expect(isTransientError(new DOMException('t', 'TimeoutError'))).toBe(true);
    expect(isTransientError(new ApiError(502, undefined, 'x'))).toBe(true);
    expect(isTransientError(new ApiError(422, 'NO_FACE', 'x'))).toBe(false);
    expect(isTransientError(new ApiError(429, 'CONCURRENT_LIMIT', 'x'))).toBe(false);
  });

  it('fingerprints depend on parameters and image', () => {
    const img = 'A'.repeat(5000) + 'B';
    expect(fingerprintOf(['a', 'b'], img)).toBe(fingerprintOf(['a', 'b'], img));
    expect(fingerprintOf(['a', 'c'], img)).not.toBe(fingerprintOf(['a', 'b'], img));
    expect(fingerprintOf(['a'], img)).not.toBe(fingerprintOf(['a'], 'C' + img.slice(1)));
  });
});

describe('job lifecycle', () => {
  const noSleep = () => Promise.resolve();

  it('cached start fetches once without polling', async () => {
    const fetch = vi.fn().mockResolvedValue({ status: 'succeeded' });
    const onStarted = vi.fn();
    const r = await startJob(
      { start: async () => ({ id: 'j', status: 'succeeded', cached: true }), fetch },
      'r',
      { onStarted, sleep: noSleep },
    );
    expect(r.status).toBe('succeeded');
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(onStarted).toHaveBeenCalledWith(expect.objectContaining({ id: 'j' }));
  });

  it('queued start polls until terminal', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce({ status: 'queued' })
      .mockResolvedValueOnce({ status: 'processing' })
      .mockResolvedValueOnce({ status: 'failed', errorCode: 'NO_FACE' });
    const r = await startJob({ start: async () => ({ id: 'j', status: 'queued' }), fetch }, 'r', { sleep: noSleep });
    expect(outcomeOf(r)).toEqual({ kind: 'failed', code: 'NO_FACE' });
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it('resume respects the remaining attempt budget and times out with 408', async () => {
    const fetch = vi.fn().mockResolvedValue({ status: 'processing' });
    await expect(resumeJob({ fetch }, 'j', { maxAttempts: 2, sleep: noSleep })).rejects.toMatchObject({ status: 408 });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('maps terminal statuses to outcomes', () => {
    expect(outcomeOf({ status: 'succeeded' })).toEqual({ kind: 'succeeded' });
    expect(outcomeOf({ status: 'blocked', errorCode: null })).toEqual({ kind: 'blocked', code: null });
  });
});
