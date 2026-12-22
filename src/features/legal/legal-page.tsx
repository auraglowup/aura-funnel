import type { ReactNode } from 'react';
import { Wordmark } from '@/components/brand/wordmark';
import { LEGAL_CONTACT_EMAIL, LEGAL_UPDATED, type Locale } from '@/config/app';
import { Link } from '@/i18n/navigation';

export type LegalDoc = 'privacy' | 'terms' | 'kvkk';

const LABELS: Record<Locale, Record<LegalDoc, string> & { updated: string; contact: string }> = {
  en: { privacy: 'Privacy Policy', terms: 'Terms of Use', kvkk: 'KVKK Disclosure (TR)', updated: 'Last updated', contact: 'Contact' },
  tr: { privacy: 'Gizlilik Politikası', terms: 'Kullanım Koşulları', kvkk: 'KVKK Aydınlatma Metni', updated: 'Son güncelleme', contact: 'İletişim' },
};

export function legalTitle(locale: Locale, doc: LegalDoc): string {
  return LABELS[locale][doc];
}

function formatDate(locale: Locale): string {
  return new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(`${LEGAL_UPDATED}T00:00:00Z`),
  );
}

/**
 * Shared chrome for the legal pages. Server-rendered, no client JS, no gate:
 * App Store review and the mobile app open these directly.
 */
export function LegalPage({ locale, doc, children }: { locale: Locale; doc: LegalDoc; children: ReactNode }) {
  const l = LABELS[locale];
  const docs: LegalDoc[] = ['privacy', 'terms', 'kvkk'];
  return (
    <div className="min-h-dvh bg-bg text-ink">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 pt-6">
        <Link href="/start" aria-label="Aura">
          <Wordmark size={24} />
        </Link>
        <nav aria-label="Language" className="flex gap-1 text-[13px] font-bold">
          <Link href={`/${doc}`} locale="en" className={locale === 'en' ? 'text-primary-strong' : 'text-ink-sub'}>
            EN
          </Link>
          <span className="text-ink-faint" aria-hidden>
            ·
          </span>
          <Link href={`/${doc}`} locale="tr" className={locale === 'tr' ? 'text-primary-strong' : 'text-ink-sub'}>
            TR
          </Link>
        </nav>
      </header>

      <main className="mx-auto max-w-3xl px-5 pt-8 pb-16">
        <h1 className="text-[30px] leading-tight font-black">{l[doc]}</h1>
        <p className="mt-2 text-[14px] text-ink-sub">
          {l.updated}: {formatDate(locale)}
        </p>
        <article
          className={[
            'mt-6 text-[15.5px] leading-relaxed',
            '[&_h2]:mt-9 [&_h2]:text-[19px] [&_h2]:font-extrabold',
            '[&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5',
            '[&_a]:font-semibold [&_a]:text-primary-strong [&_a]:underline',
            '[&_table]:mt-4 [&_table]:w-full [&_table]:border-collapse [&_table]:text-[14.5px]',
            '[&_td]:border [&_td]:border-ink/10 [&_td]:p-2.5 [&_td]:align-top',
            '[&_th]:border [&_th]:border-ink/10 [&_th]:bg-surface [&_th]:p-2.5 [&_th]:text-left',
          ].join(' ')}
        >
          {children}
        </article>
      </main>

      <footer className="mx-auto flex max-w-3xl flex-wrap gap-x-4 gap-y-2 border-t border-ink/10 px-5 py-6 text-[13px] text-ink-sub">
        {docs.map((d) => (
          <Link key={d} href={`/${d}`} className={d === doc ? 'font-bold text-ink' : 'underline'}>
            {l[d]}
          </Link>
        ))}
        <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="underline">
          {l.contact}: {LEGAL_CONTACT_EMAIL}
        </a>
      </footer>
    </div>
  );
}

export function Mail() {
  return <a href={`mailto:${LEGAL_CONTACT_EMAIL}`}>{LEGAL_CONTACT_EMAIL}</a>;
}
