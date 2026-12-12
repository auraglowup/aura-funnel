import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { ProcedureCatalog } from '@/features/procedures/procedure-catalog';
import { normalizeCategory } from '@/lib/api/catalog-mapping';

export default async function ProcedureCatalogPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; category: string }>;
  searchParams: Promise<{ preselect?: string | string[] }>;
}) {
  const { locale, category: slug } = await params;
  setRequestLocale(locale);
  // URL slugs: surgical | non-surgical (§2). Anything else is a 404.
  const category = slug === 'surgical' || slug === 'non-surgical' ? normalizeCategory(slug) : null;
  if (!category) notFound();
  const raw = (await searchParams).preselect;
  const preselect = (Array.isArray(raw) ? raw.join(',') : (raw ?? ''))
    .split(',')
    .map((s) => s.trim())
    .filter((s) => /^[a-z_]{1,40}$/.test(s))
    .slice(0, 20);
  return <ProcedureCatalog key={category} category={category} preselect={preselect} />;
}
