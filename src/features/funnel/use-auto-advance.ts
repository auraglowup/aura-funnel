'use client';

import { useEffect, useRef } from 'react';

/** Single-select steps advance ~220 ms after a tap, like mobile. */
export function useAutoAdvance(onNext: () => void, delayMs = 220) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  return () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(onNext, delayMs);
  };
}
