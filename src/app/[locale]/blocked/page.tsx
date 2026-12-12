import { ShieldAlert } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';

/** Hard block for users who said they are under 18 — remembered by cookie (§2 row 2). */
export default async function BlockedPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <main className="flex min-h-dvh items-center justify-center bg-canvas px-6 text-ink-ob">
      <div className="max-w-sm text-center">
        <ShieldAlert className="mx-auto size-12 text-primary-strong" aria-hidden />
        <h1 className="mt-4 text-[24px] font-black">{t('disclaimerUnder18Title')}</h1>
        <p className="mt-2 text-[15px] leading-normal text-ink-ob-sub">{t('disclaimerUnder18Body')}</p>
        <p className="mt-6 text-[13px] text-ink-ob-sub">{t('webBlockedHint')}</p>
      </div>
    </main>
  );
}
