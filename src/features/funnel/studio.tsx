'use client';

import { ArrowRight, Smartphone } from 'lucide-react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { buttonClass } from '@/components/ui/button';
import { CreditBanner } from '@/features/credits/credit-banner';
import { Link } from '@/i18n/navigation';

interface Card {
  titleKey: string;
  descKey: string;
  emoji: string;
  bg: string;
  image: string;
  href: string;
}

/** The AI features that stay on the web (today_tab.dart cards 1–3). */
const CARDS: Card[] = [
  { titleKey: 'faceHarmonyTitle', descKey: 'faceHarmonyDesc', emoji: '◌', bg: '#FFEAF0', image: 'kart-3', href: '/app/face-harmony' },
  { titleKey: 'gtCard1Title', descKey: 'gtCard1Desc', emoji: '🔬', bg: '#E6F2FF', image: 'kart-1', href: '/app/procedures/surgical' },
  { titleKey: 'gtCard2Title', descKey: 'gtCard2Desc', emoji: '✨', bg: '#E8FAF0', image: 'kart-2', href: '/app/procedures/non-surgical' },
];

/** Post-funnel hub: the three web features, credits, and the way to the app. */
export function Studio() {
  const t = useTranslations();
  return (
    <main className="mx-auto max-w-5xl px-page-x pt-6 pb-12 md:pt-12">
      <h1 className="text-page-title">{t('webStudioTitle')}</h1>
      <p className="mt-1 max-w-xl text-page-subtitle">{t('webStudioSub')}</p>
      <div className="mt-4 md:max-w-md">
        <CreditBanner />
      </div>

      <ul className="mt-6 grid gap-3.5 md:grid-cols-3 md:gap-5">
        {CARDS.map((card, i) => (
          <li key={card.href}>
            <Link
              href={card.href}
              className="group flex h-full items-center gap-4 rounded-lg p-3 shadow-card transition-transform hover:-translate-y-0.5 md:flex-col md:items-stretch md:p-3.5"
              style={{ backgroundColor: card.bg }}
            >
              <span className="relative size-24 shrink-0 overflow-hidden rounded-md md:aspect-[4/3] md:size-auto">
                <Image
                  src={`/assets/cards/${card.image}.webp`}
                  alt=""
                  fill
                  sizes="(min-width: 768px) 30vw, 96px"
                  priority={i < 2}
                  className="object-cover"
                />
              </span>
              <span className="min-w-0 flex-1 md:pt-1">
                <span className="flex items-center gap-2 text-[18px] leading-tight font-black md:text-[20px]">
                  <span aria-hidden>{card.emoji}</span>
                  {t(card.titleKey)}
                </span>
                <span className="mt-1 line-clamp-2 block text-[13.5px] leading-snug text-ink-sub">{t(card.descKey)}</span>
                <span className="mt-2 inline-flex items-center gap-1 text-[13.5px] font-bold text-primary-strong">
                  {t('gtStart')}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <AppPromo className="mt-8" />
    </main>
  );
}

/** Everything that is not on the web lives in the app. */
export function AppPromo({ className = '', titleKey = 'webAppPromoTitle', bodyKey = 'webAppPromoBody' }: { className?: string; titleKey?: string; bodyKey?: string }) {
  const t = useTranslations();
  return (
    <section className={`flex flex-col gap-4 rounded-lg bg-ink p-5 text-white md:flex-row md:items-center md:p-6 ${className}`}>
      <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-white/10" aria-hidden>
        <Smartphone className="size-6" />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="text-[18px] font-black">{t(titleKey)}</h2>
        <p className="mt-1 text-[14px] leading-snug opacity-80">{t(bodyKey)}</p>
      </div>
      <Link href="/get-the-app" className={buttonClass('primary', true, 'md:w-auto')}>
        {t('webGetApp')}
      </Link>
    </section>
  );
}
