import { setRequestLocale } from 'next-intl/server';
import { ProcedureResult } from '@/features/results/procedure-result';

export default async function ProcedureResultPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return <ProcedureResult id={decodeURIComponent(id)} />;
}
