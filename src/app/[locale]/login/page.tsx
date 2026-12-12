import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';
import { LoginForm } from '@/features/account/login-form';

export default async function LoginPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <main className="min-h-dvh bg-bg text-ink">
      <div className="mx-auto max-w-md px-page-x pt-[max(3rem,env(safe-area-inset-top))] pb-10 animate-step">
        <h1 className="text-[28px] leading-tight font-black tracking-[-0.6px]">{t('webLoginTitle')}</h1>
        <p className="mt-2 mb-7 text-page-subtitle">{t('webLoginSub')}</p>
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
