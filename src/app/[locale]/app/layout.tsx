import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { FunnelShell } from '@/features/funnel/funnel-shell';

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AppLayout({ children }: { children: ReactNode }) {
  return <FunnelShell>{children}</FunnelShell>;
}
