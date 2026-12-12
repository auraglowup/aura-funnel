'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { creditsApi } from '@/lib/api/credits';
import { ENTITLEMENT_QUERY_KEY, fetchEntitlement, useEntitlement } from '@/lib/entitlement/client';
import type { CreditSnapshot } from './credit-state';

export const CREDITS_QUERY_KEY = ['credits'] as const;

/** Credits + display-only Pro flag. The BFF decides premium for the request itself. */
export function useCredits(): CreditSnapshot & { isError: boolean } {
  const ent = useEntitlement();
  const q = useQuery({ queryKey: CREDITS_QUERY_KEY, queryFn: () => creditsApi.get(), staleTime: 30_000 });
  return {
    loading: ent.isPending || q.isPending,
    unlimited: ent.data?.isPro === true,
    credits: q.data?.credits ?? null,
    isError: q.isError,
  };
}

/** Refresh both (before a generation and after a success, §6.5). Never throws. */
export function useRefreshCredits() {
  const qc = useQueryClient();
  return useCallback(async (): Promise<{ unlimited: boolean; credits: number | null }> => {
    const [ent, cr] = await Promise.allSettled([
      qc.fetchQuery({ queryKey: ENTITLEMENT_QUERY_KEY, queryFn: ({ signal }) => fetchEntitlement(signal), staleTime: 0 }),
      qc.fetchQuery({ queryKey: CREDITS_QUERY_KEY, queryFn: () => creditsApi.get(), staleTime: 0 }),
    ]);
    return {
      unlimited: ent.status === 'fulfilled' && ent.value.isPro,
      credits: cr.status === 'fulfilled' ? cr.value.credits : null,
    };
  }, [qc]);
}
