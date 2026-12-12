import { setRequestLocale } from 'next-intl/server';
import { FaceHarmonyScreen } from '@/features/face-harmony/face-harmony-screen';

export default async function FaceHarmonyPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return <FaceHarmonyScreen />;
}
