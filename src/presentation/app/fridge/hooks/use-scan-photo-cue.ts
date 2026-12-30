import { useEffect, useState } from 'react';
import { Numbers } from '@shared-kernel/core';
import { ScanTiming } from '@presentation/app/fridge/model/scan/scan-timing';

/**
 * Which photo the analysing step highlights: the first, then each next one
 * every `ScanTiming.photoMs`, holding on the last until the scan answers.
 */
export const useScanPhotoCue = (count: number): number => {
  const [index, setIndex] = useState(Numbers.zero);
  useEffect(() => {
    if (count <= Numbers.one) return;
    const id = setInterval(() => {
      setIndex((current) => Math.min(count - Numbers.one, current + Numbers.one));
    }, ScanTiming.photoMs);
    return () => clearInterval(id);
  }, [count]);
  return index;
};
