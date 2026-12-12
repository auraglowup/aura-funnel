'use client';

import { ArrowRight, Clock, Lock, ScanFace } from 'lucide-react';
import Image from 'next/image';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { LEGAL_URLS, type Locale } from '@/config/app';
import { useRouter } from '@/i18n/navigation';
import { track } from '@/lib/analytics';
import { captureAttribution } from '@/lib/attribution';
import { setOnboardedCookie } from '@/lib/onboarded-cookie';
import { clearScan } from './scan-store';
import { useOnboarding } from '@/lib/stores/onboarding';
import { useHydrated } from '@/lib/stores/persist';
import { useSettings } from '@/lib/stores/settings';
import { FunnelFrame, LanguageToggle } from './funnel-frame';
import { FIRST_QUIZ_PATH, guardQuizStep, quizPath } from './quiz';
import type { Angle } from './angles';

/** Facial areas Face Harmony looks at (labels only, not results). */
const TAGS = [
  { key: 'webLandTagNose', side: 'left', top: '16%' },
  { key: 'webLandTagLips', side: 'right', top: '30%' },
  { key: 'webLandTagJaw', side: 'left', top: '62%' },
  { key: 'webLandTagSymmetry', side: 'right', top: '72%' },
] as const;

/**
 * Ad landing (/start/<angle>, sima pattern): angle-matched promise over a scanned
 * portrait, trust chips, one CTA into the quiz. No before/after imagery and no
 * invented ratings (§14.8, legal).
 */
export function Landing({ angle }: { angle: Angle }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const router = useRouter();
  const obReady = useHydrated(useOnboarding);
  const settingsReady = useHydrated(useSettings);
  const ready = obReady && settingsReady;

  const [finished, setFinished] = useState(false);

  useEffect(() => captureAttribution(), []);
  useEffect(() => {
    if (!ready) return;
    useOnboarding.getState().setAngle(angle.id);
    track('ob_step_viewed', { step: 'welcome', angle: angle.id });
    const ob = useOnboarding.getState();
    // The landing always shows the funnel; someone who already finished gets a way back to the app.
    if (ob.completed && useSettings.getState().onboardingComplete) {
      setOnboardedCookie(); // finished before the cookie existed → /app stays reachable
      setFinished(true);
    }
  }, [ready, angle.id]);

  const start = () => {
    useSettings.getState().setLocale(locale);
    const ob = useOnboarding.getState();
    if (ob.completed) {
      // A finished user starting again gets a fresh analysis, not their old answers.
      ob.reset();
      ob.setAngle(angle.id);
      clearScan();
      router.push(FIRST_QUIZ_PATH);
      return;
    }
    router.push(ob.resumeStep ? quizPath(guardQuizStep(ob.resumeStep, ob)) : FIRST_QUIZ_PATH);
  };

  const perks = [
    { icon: ScanFace, label: t('webQuizFree') },
    { icon: Clock, label: t('webQuizMinute') },
    { icon: Lock, label: t('webQuizPrivate') },
  ];

  return (
    <FunnelFrame back={false} wide right={<LanguageToggle />}>
      <main className="relative flex flex-1 flex-col overflow-hidden px-5 pt-2 pb-8 md:grid md:grid-cols-[1fr_minmax(0,440px)] md:items-center md:gap-12 md:px-6 md:pt-6">
        {/* Hero: portrait with scan line and area tags */}
        <div className="relative mx-auto w-full max-w-[330px] md:order-2 md:max-w-none">
          <div className="relative mx-auto aspect-[4/5] w-[62%] overflow-hidden rounded-[28px] shadow-raised md:w-[78%]">
            <Image src={angle.image} alt="" fill priority sizes="(min-width: 768px) 360px, 210px" className="object-cover" />
            <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink/35 via-transparent to-transparent" />
            <span aria-hidden className="absolute inset-x-5 h-[2px] [animation:scan_3.2s_ease-in-out_infinite]">
              <span className="absolute inset-0 bg-gradient-to-r from-white/0 via-white to-white/0 shadow-[0_0_14px_4px_rgb(255_255_255/0.6)]" />
            </span>
          </div>
          {TAGS.map((tag, i) => (
            <span
              key={tag.key}
              aria-hidden
              className={`absolute flex items-center gap-1.5 rounded-[12px] border border-primary/15 bg-white/85 px-2.5 py-1.5 text-[11.5px] font-extrabold text-ink shadow-soft backdrop-blur animate-rise ${
                tag.side === 'left' ? 'left-0 -rotate-3' : 'right-0 rotate-3'
              }`}
              style={{ top: tag.top, animationDelay: `${400 + i * 130}ms` }}
            >
              <span className="size-1.5 rounded-full bg-primary-strong" />
              {t(tag.key)}
            </span>
          ))}
        </div>

        <div className="mt-5 md:order-1 md:mt-0">
          <p className="text-center text-[12px] font-extrabold tracking-[0.12em] text-primary-strong uppercase md:text-left">
            {t(angle.eyebrowKey)}
          </p>
          <h1 className="mt-2 text-center text-[29px] leading-[1.08] font-black tracking-[-0.8px] md:text-left md:text-[46px] md:tracking-[-1.4px]">
            {t(angle.titleKey)}
          </h1>
          <p className="mt-2.5 text-center text-[15.5px] leading-normal text-ink-ob-sub md:text-left md:text-[18px]">{t(angle.subKey)}</p>

          <ul className="mt-5 flex flex-wrap justify-center gap-2 md:justify-start">
            {perks.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-1.5 rounded-pill bg-surface px-2.5 py-1 text-[12px] font-bold text-ink-ob/75 shadow-soft md:px-3 md:py-1.5 md:text-[12.5px]">
                <Icon className="size-3.5 text-primary-strong" aria-hidden />
                {label}
              </li>
            ))}
          </ul>

          <div className="mt-6 md:mt-8 md:max-w-sm">
            <Button icon={<ArrowRight className="size-5" />} className="flex-row-reverse" onClick={start} disabled={!ready}>
              {t('webLandCta')}
            </Button>
            {finished && (
              <Button variant="ghost" className="mt-1" onClick={() => router.push('/app')}>
                {t('webLandToApp')}
              </Button>
            )}
          </div>
          <p className="mt-4 text-center text-[11px] leading-snug text-ink-ob/45 md:text-left">{t('obWelcomeDisclaimer')}</p>
          <p className="mt-1 text-center text-[11px] leading-snug text-ink-ob/45 md:text-left">
            {t('obWelcomeLegalPre')}
            <a href={LEGAL_URLS.terms} target="_blank" rel="noopener" className="text-primary-strong underline">
              {t('termsOfService')}
            </a>
            {t('obWelcomeLegalMid')}
            <a href={LEGAL_URLS.privacy} target="_blank" rel="noopener" className="text-primary-strong underline">
              {t('privacyPolicy')}
            </a>
            {t('obWelcomeLegalPost')}
          </p>
        </div>
      </main>
    </FunnelFrame>
  );
}
