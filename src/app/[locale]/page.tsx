import { redirect } from '@/i18n/navigation';

/** `/` → the funnel entry; /start decides whether to resume or go to /app. */
export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  redirect({ href: '/start', locale });
}
