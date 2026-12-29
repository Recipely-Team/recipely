import { useEffect, useEffectEvent, useRef } from 'react';
import { ValueConstants } from '@core/constants';

/**
 * Calls `onElapsed` once `durationMs` of un-paused time has passed.
 *
 * @remarks
 * - **The duration may change mid-flight** (a screen reader answers a moment after mount); the time already spent counts.
 * - **Pausing keeps what is left.** Hover, press, drag and focus stop the clock; letting go resumes
 *   with the time that remained, not a fresh full duration.
 * - The timer lives in an effect, so it never runs during render and is cleared on unmount.
 */
export const useBannerTimer = (durationMs: number, isPaused: boolean, onElapsed: () => void): void => {
  const consumed = useRef(ValueConstants.zero);
  const elapsed = useEffectEvent(onElapsed);

  useEffect(() => {
    if (isPaused) return;
    const startedAt = Date.now();
    const timer = setTimeout(() => elapsed(), Math.max(ValueConstants.zero, durationMs - consumed.current));
    return () => {
      clearTimeout(timer);
      consumed.current += Date.now() - startedAt;
    };
  }, [isPaused, durationMs]);
};
