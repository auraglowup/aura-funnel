import { setRequestLocale } from 'next-intl/server';
import { GetTheApp } from '@/features/account/get-the-app';

export default async function GetTheAppPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <main className="min-h-dvh bg-bg text-ink">
      <div className="mx-auto max-w-md px-page-x pt-[max(3rem,env(safe-area-inset-top))] pb-10 animate-step">
        <GetTheApp />
      </div>
    </main>
  );
}
