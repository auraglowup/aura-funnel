import { setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';
import { DisclaimerScreen } from '@/features/gate/disclaimer-screen';

export default async function DisclaimerPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <Suspense>
      <DisclaimerScreen />
    </Suspense>
  );
}
