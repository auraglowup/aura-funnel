'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { POLLING, SIGNED_URL_TTL_MS } from '@/config/app';
import { ApiError, isTerminalStatus } from '@/lib/api/types';

/**
 * A single job/preview for a result page. URLs are signed for ~1 h, so the data is
 * considered stale after 50 min (refetch on focus) and never persisted (§6.6).
 * A job that is still running (opened from History) keeps polling.
 */
export function useResultJob<J extends { status: string; resultUrl: string | null }>(
  key: readonly unknown[],
  fetcher: (signal?: AbortSignal) => Promise<J>,
) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => fetcher(signal),
    staleTime: SIGNED_URL_TTL_MS,
    refetchOnWindowFocus: true,
    retry: (n, e) => !(e instanceof ApiError && e.status === 404) && n < 1,
    refetchInterval: (query) => {
      const d = query.state.data;
      return d && !isTerminalStatus(d.status) ? POLLING.intervalMs : false;
    },
  });

  /** Re-fetch for a fresh signed URL right before save/share. */
  const freshUrl = useCallback(async () => {
    const job = await qc.fetchQuery({ queryKey: key, queryFn: ({ signal }) => fetcher(signal), staleTime: 0 });
    return job.resultUrl;
  }, [qc, key, fetcher]);

  return { ...q, freshUrl };
}
