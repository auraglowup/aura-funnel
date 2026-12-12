import { setRequestLocale } from 'next-intl/server';
import { CheckoutSuccess } from '@/features/account/checkout-success';

export default async function CheckoutSuccessPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <CheckoutSuccess />;
}
