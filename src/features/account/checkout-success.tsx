'use client';

import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { buttonClass } from '@/components/ui/button';
import { completeOnboarding } from '@/features/onboarding/complete';
import { Link } from '@/i18n/navigation';
import { takeCheckout } from '@/features/paywall/checkout-memo';
import { track } from '@/lib/analytics';
import { ENTITLEMENT_QUERY_KEY, fetchEntitlement } from '@/lib/entitlement/client';
import { useOnboarding } from '@/lib/stores/onboarding';

const POLL_MS = 1000;
const MAX_WAIT_MS = 15_000;

/**
 * Post-checkout landing (§10): webhooks are the source of truth, so poll the
 * server entitlement until Pro shows up, then push account creation + app download.
 */
export function CheckoutSuccess() {
  const t = useTranslations();
  const [startedAt] = useState(() => Date.now());
  const [timedOut, setTimedOut] = useState(false);
  const { data } = useQuery({
    queryKey: ENTITLEMENT_QUERY_KEY,
    queryFn: ({ signal }) => fetchEntitlement(signal),
    refetchInterval: (q) => (q.state.data?.isPro || timedOut ? false : POLL_MS),
    staleTime: 0,
  });
  const isPro = data?.isPro === true;
  const tracked = useRef(false);
  const [returnTo, setReturnTo] = useState<string | null>(null);

  useEffect(() => {
    if (isPro || timedOut) return;
    const id = setTimeout(() => setTimedOut(true), MAX_WAIT_MS - (Date.now() - startedAt));
    return () => clearTimeout(id);
  }, [isPro, timedOut, startedAt]);

  useEffect(() => {
    if (!isPro || tracked.current) return;
    tracked.current = true;
    // Plan from this tab's checkout; null when returning on another device or tab.
    const memo = takeCheckout();
    if (memo?.returnTo) setReturnTo(memo.returnTo);
    track('purchase_success', {
      plan: memo?.plan ?? null,
      price: memo?.price ?? null,
      currency: memo?.currency ?? null,
      paywall_variant: memo?.paywall_variant ?? null,
      confirm_ms: Date.now() - startedAt,
    });
    if (!useOnboarding.getState().completed) completeOnboarding();
  }, [isPro, startedAt]);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-bg px-page-x text-ink">
      <div className="w-full max-w-md text-center animate-step">
        {isPro ? (
          <CheckCircle2 className="mx-auto size-14 text-success" aria-hidden />
        ) : (
          <Loader2 className="mx-auto size-12 animate-spin text-primary" aria-hidden />
        )}
        <h1 className="mt-5 text-[24px] leading-tight font-black" role="status" aria-live="polite">
          {isPro ? t('webCheckoutConfirmed') : t('webCheckoutConfirming')}
        </h1>
        {timedOut && !isPro && <p className="mt-3 text-body">{t('webCheckoutSlow')}</p>}
        {isPro && returnTo && (
          <a href={returnTo} className={buttonClass('primary', true, 'mt-8')}>
            {t('webGenerateLocked')}
          </a>
        )}
        {(isPro || timedOut) && (
          <div className="mt-8 rounded-md bg-surface p-5 text-left shadow-card">
            <p className="text-card-title">{t('webCheckoutCreateAccount')}</p>
            <p className="mt-1 text-body">{t('webCheckoutCreateAccountSub')}</p>
            <Link
              href={{ pathname: '/login', query: { intent: 'create', next: '/get-the-app' } }}
              className={buttonClass('primary', true, 'mt-4')}
            >
              {t('webCheckoutCreateAccount')}
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
