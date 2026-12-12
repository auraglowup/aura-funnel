import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { pollUntilDone, request } from './client';
import { ApiError } from './types';

async function failure(p: Promise<unknown>): Promise<ApiError> {
  try {
    await p;
  } catch (e) {
    return e as ApiError;
  }
  throw new Error('expected rejection');
}

const fakeFetch = (status: number, body: unknown) =>
  vi.fn(
    async () => new Response(body === undefined ? null : JSON.stringify(body), { status }),
  ) as unknown as typeof fetch;

describe('request', () => {
  it('parses success bodies through the schema', async () => {
    const fetchImpl = fakeFetch(200, { credits: 2 });
    await expect(request('/credits', z.object({ credits: z.number() }), { fetchImpl })).resolves.toEqual({
      credits: 2,
    });
    expect(fetchImpl).toHaveBeenCalledWith(
      '/api/proxy/credits',
      expect.objectContaining({ headers: expect.any(Object) }),
    );
  });

  it('throws ApiError with status, code and message from the error body', async () => {
    const err = await failure(
      request('/x', z.unknown(), {
        fetchImpl: fakeFetch(422, { code: 'NO_FACE', error: 'no face' }),
      }),
    );
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 422, code: 'NO_FACE', message: 'no face' });
  });

  it('falls back to "HTTP <status>" for non-JSON errors', async () => {
    const err = await failure(request('/x', z.unknown(), { fetchImpl: fakeFetch(503, undefined) }));
    expect(err.message).toBe('HTTP 503');
  });

  it('rejects responses that do not match the schema', async () => {
    const err = await failure(request('/x', z.object({ a: z.string() }), { fetchImpl: fakeFetch(200, { a: 1 }) }));
    expect(err).toMatchObject({ code: 'INVALID_RESPONSE' });
  });
});

describe('pollUntilDone (§6.6)', () => {
  const noSleep = vi.fn(async () => {});

  it('returns on the first terminal status', async () => {
    const statuses = ['queued', 'processing', 'succeeded'];
    const onStatus = vi.fn();
    const job = await pollUntilDone(async () => ({ status: statuses.shift()! }), { sleep: noSleep, onStatus });
    expect(job.status).toBe('succeeded');
    expect(onStatus.mock.calls.map((c) => c[0])).toEqual(['queued', 'processing', 'succeeded']);
  });

  it.each(['failed', 'blocked'])('treats %s as terminal', async (s) => {
    await expect(pollUntilDone(async () => ({ status: s }), { sleep: noSleep })).resolves.toEqual({ status: s });
  });

  it('gives up with a 408 after maxAttempts (default 40 × 3 s)', async () => {
    const fetchOnce = vi.fn(async () => ({ status: 'processing' }));
    const sleep = vi.fn(async () => {});
    const err = await failure(pollUntilDone(fetchOnce, { sleep }));
    expect(err).toMatchObject({ status: 408 });
    expect(fetchOnce).toHaveBeenCalledTimes(40);
    expect(sleep).toHaveBeenCalledWith(3000, undefined);
  });

  it('stops when aborted', async () => {
    const ac = new AbortController();
    const fetchOnce = vi.fn(async () => {
      ac.abort();
      return { status: 'queued' };
    });
    await expect(pollUntilDone(fetchOnce, { signal: ac.signal })).rejects.toBeDefined();
    expect(fetchOnce).toHaveBeenCalledTimes(1);
  });
});
