import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { ANGLE_IDS, angleFor, DEFAULT_ANGLE } from '@/features/funnel/angles';
import { Landing } from '@/features/funnel/landing';
import { routing } from '@/i18n/routing';

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => [
    { locale, angle: [] },
    ...ANGLE_IDS.filter((a) => a !== DEFAULT_ANGLE).map((a) => ({ locale, angle: [a] })),
  ]);
}

export const dynamicParams = false;

/** Ad landing: /start (default angle) or /start/<angle> (src/funnel-config/angles.json). */
export default async function StartPage({ params }: { params: Promise<{ locale: string; angle?: string[] }> }) {
  const { locale, angle: segments } = await params;
  setRequestLocale(locale);
  if (segments && segments.length > 1) notFound();
  const angle = angleFor(segments?.[0]);
  if (!angle) notFound();
  return <Landing angle={angle} />;
}
