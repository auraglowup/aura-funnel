import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { QUIZ_STEPS, quizSlug, stepFromSlug } from '@/features/funnel/quiz';
import { QuizScreen } from '@/features/funnel/quiz-screen';
import { routing } from '@/i18n/routing';

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => QUIZ_STEPS.map((s) => ({ locale, step: quizSlug(s.id) })));
}

export const dynamicParams = false;

export default async function QuizPage({ params }: { params: Promise<{ locale: string; step: string }> }) {
  const { locale, step: slug } = await params;
  setRequestLocale(locale);
  const step = stepFromSlug(slug);
  if (!step) notFound();
  return <QuizScreen stepId={step.id} />;
}
