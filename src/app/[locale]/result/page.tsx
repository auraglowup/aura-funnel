import { setRequestLocale } from 'next-intl/server';
import { FunnelResult } from '@/features/funnel/result';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return <FunnelResult />;
}
