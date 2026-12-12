import { setRequestLocale } from 'next-intl/server';
import { Processing } from '@/features/funnel/processing';

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return <Processing />;
}
