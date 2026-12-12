'use client';

import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useRouter } from '@/i18n/navigation';
import { ENTITLEMENT_QUERY_KEY } from '@/lib/entitlement/client';
import { Paywall } from './paywall';
import { isHardPaywall, type PaywallSource } from './plans';

const PaywallContext = createContext<(source: PaywallSource) => void>(() => {});

/**
 * Soft paywalls open as a closable sheet over the current route (mobile pushes
 * PaywallScreen). The hard preview paywall is its own page (/paywall, sima pattern):
 * no close control, browser Back returns to the preview screen.
 */
export function PaywallHost({ children }: { children: ReactNode }) {
  const [source, setSource] = useState<PaywallSource | null>(null);
  const qc = useQueryClient();
  const router = useRouter();
  const open = useCallback(
    (s: PaywallSource) => {
      if (isHardPaywall(s)) {
        router.push({ pathname: '/paywall', query: { source: s, returnTo: `${window.location.pathname}${window.location.search}` } });
        return;
      }
      setSource(s);
    },
    [router],
  );

  useEffect(() => {
    if (!source) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSource(null);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [source]);

  const close = useCallback(() => {
    setSource(null);
    void qc.invalidateQueries({ queryKey: ENTITLEMENT_QUERY_KEY });
  }, [qc]);

  const value = useMemo(() => open, [open]);
  return (
    <PaywallContext.Provider value={value}>
      {children}
      {source && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 overflow-y-auto bg-bg">
          <Paywall source={source} onClose={close} />
        </div>
      )}
    </PaywallContext.Provider>
  );
}

export const useOpenPaywall = () => useContext(PaywallContext);
