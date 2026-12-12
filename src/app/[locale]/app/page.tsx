import { setRequestLocale } from 'next-intl/server';
import { Studio } from '@/features/funnel/studio';

export default async function StudioPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return <Studio />;
}
