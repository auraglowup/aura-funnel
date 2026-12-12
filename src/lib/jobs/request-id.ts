/**
 * Idempotency (§6.6): a fresh requestId per user-initiated attempt, but the SAME id
 * when the user retries the same attempt after a transient start failure, so the
 * backend can dedupe a POST that actually went through.
 */
import { ApiError } from '@/lib/api/types';

export interface AttemptMemo {
  fingerprint: string;
  requestId: string;
  /** true when the last start with this id failed transiently (network / timeout / 5xx) */
  reusable: boolean;
}

export function requestIdFor(
  memo: AttemptMemo | null,
  fingerprint: string,
  newId: () => string = () => crypto.randomUUID(),
): AttemptMemo {
  if (memo && memo.reusable && memo.fingerprint === fingerprint) return { ...memo, reusable: false };
  return { fingerprint, requestId: newId(), reusable: false };
}

/** Could the request have reached the server without us seeing the answer? */
export function isTransientError(e: unknown): boolean {
  if (e instanceof ApiError) return e.status >= 500 && e.status !== 501;
  if (e instanceof DOMException) return e.name === 'TimeoutError' || e.name === 'AbortError';
  return e instanceof TypeError; // fetch network failure
}

/** Cheap, stable fingerprint of an attempt: its parameters plus a sample of the image. */
export function fingerprintOf(parts: readonly string[], imageBase64: string): string {
  let h = 5381;
  const step = Math.max(1, Math.floor(imageBase64.length / 512));
  for (let i = 0; i < imageBase64.length; i += step) h = ((h << 5) + h + imageBase64.charCodeAt(i)) | 0;
  return `${parts.join('|')}#${imageBase64.length}:${(h >>> 0).toString(36)}`;
}
