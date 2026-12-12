'use client';

/**
 * Client view of the entitlement. Read-only and display-only: it comes from
 * /api/entitlement (server-derived) and is never persisted to storage. Every paid
 * action is still enforced by the BFF + backend regardless of what this says.
 */
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import type { Entitlement } from './types';

const entitlementSchema = z.object({
  isPro: z.boolean(),
  source: z.enum(['none', 'revenuecat', 'stripe']),
  reason: z.enum(['billing_provider_pending', 'no_active_subscription', 'lookup_failed']).optional(),
  checkedAt: z.string(),
});

export async function fetchEntitlement(signal?: AbortSignal): Promise<Entitlement> {
  const res = await fetch('/api/entitlement', { cache: 'no-store', signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return entitlementSchema.parse(await res.json());
}

export const ENTITLEMENT_QUERY_KEY = ['entitlement'] as const;

export function useEntitlement() {
  return useQuery({
    queryKey: ENTITLEMENT_QUERY_KEY,
    queryFn: ({ signal }) => fetchEntitlement(signal),
    staleTime: 60_000,
  });
}
