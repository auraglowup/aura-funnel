import { ChevronLeft } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { AccountView } from '@/features/account/account-view';
import { Link } from '@/i18n/navigation';

export default async function AccountPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <main className="min-h-dvh bg-bg text-ink">
      <div className="mx-auto max-w-md px-page-x pt-[max(1rem,env(safe-area-inset-top))] pb-10">
        <Link href="/app" className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-xs px-2 text-[14px] font-bold text-ink-sub hover:text-ink">
          <ChevronLeft className="size-5" aria-hidden />
          {t('webStudio')}
        </Link>
        <h1 className="mt-2 mb-6 text-page-title">{t('webAccountTitle')}</h1>
        <AccountView />
      </div>
    </main>
  );
}
