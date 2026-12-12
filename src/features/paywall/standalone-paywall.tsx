'use client';

import { useSearchParams } from 'next/navigation';
import { useRouter } from '@/i18n/navigation';
import { safeReturn } from './checkout-memo';
import { FunnelPaywall } from './funnel-paywall';
import { Paywall } from './paywall';
import { isHardPaywall, toPaywallSource } from './plans';

export function StandalonePaywall() {
  const router = useRouter();
  const params = useSearchParams();
  const source = toPaywallSource(params.get('source'));
  if (isHardPaywall(source)) return <FunnelPaywall returnTo={safeReturn(params.get('returnTo'))} />;
  const close = () => {
    if (window.history.length > 1) router.back();
    else router.replace('/app');
  };
  return <Paywall source={source} onClose={close} />;
}
