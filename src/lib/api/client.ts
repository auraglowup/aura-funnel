/**
 * Browser-side API client. Always talks to the BFF (/api/proxy), which injects
 * deviceId and the server-derived entitlement. This client never sends either.
 */
import type { z } from 'zod';
import { CLIENT_API_BASE, POLLING, TIMEOUTS } from '@/config/app';
import { ApiError, isTerminalStatus, type ApiErrorBody } from './types';

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  timeoutMs?: number;
  json?: unknown;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

export async function request<S extends z.ZodTypeAny>(
  path: string,
  schema: S,
  { timeoutMs = TIMEOUTS.defaultMs, json, baseUrl = CLIENT_API_BASE, fetchImpl = fetch, ...init }: RequestOptions = {},
): Promise<z.output<S>> {
  const res = await fetchImpl(`${baseUrl}${path}`, {
    ...init,
    body: json === undefined ? undefined : JSON.stringify(json),
    headers: { 'Content-Type': 'application/json', ...init.headers },
    signal: init.signal ?? AbortSignal.timeout(timeoutMs),
  });
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    // empty / non-JSON body
  }
  if (!res.ok) {
    const b = (body ?? {}) as ApiErrorBody;
    throw new ApiError(res.status, b.code, b.error ?? `HTTP ${res.status}`);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new ApiError(res.status, 'INVALID_RESPONSE', `Invalid response for ${path}`);
  return parsed.data;
}

export interface PollOptions {
  intervalMs?: number;
  maxAttempts?: number;
  onStatus?: (status: string) => void;
  signal?: AbortSignal;
  /** Injectable for tests and for visibility-aware waiting. */
  sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
}

export const defaultSleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const t = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(t);
        reject(signal.reason);
      },
      { once: true },
    );
  });

/** §6.6: poll every 3 s, max 40 attempts (120 s), then 408. */
export async function pollUntilDone<T extends { status: string }>(
  fetchOnce: () => Promise<T>,
  {
    intervalMs = POLLING.intervalMs,
    maxAttempts = POLLING.maxAttempts,
    onStatus,
    signal,
    sleep = defaultSleep,
  }: PollOptions = {},
): Promise<T> {
  for (let i = 0; i < maxAttempts; i++) {
    signal?.throwIfAborted();
    const job = await fetchOnce();
    onStatus?.(job.status);
    if (isTerminalStatus(job.status)) return job;
    if (i < maxAttempts - 1) await sleep(intervalMs, signal);
  }
  throw new ApiError(408, undefined, 'Request timed out');
}

export const newRequestId = (): string => crypto.randomUUID();
