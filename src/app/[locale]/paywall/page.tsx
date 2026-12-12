import { setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';
import { StandalonePaywall } from '@/features/paywall/standalone-paywall';

export default async function PaywallPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <Suspense>
      <StandalonePaywall />
    </Suspense>
  );
}
