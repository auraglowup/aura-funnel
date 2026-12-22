import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import type { Locale } from '@/config/app';
import { TermsContent } from '@/features/legal/terms-content';
import { LegalPage, legalTitle } from '@/features/legal/legal-page';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return {
    title: `${legalTitle(locale as Locale, 'terms')} · Aura GlowUp`,
    alternates: { languages: { en: '/terms', tr: '/tr/terms' } },
  };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <LegalPage locale={locale as Locale} doc="terms">
      <TermsContent locale={locale as Locale} />
    </LegalPage>
  );
}
