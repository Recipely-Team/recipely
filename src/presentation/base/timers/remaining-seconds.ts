import { Numbers } from '@shared-kernel/core';
import { TimerTimeConstants } from '@presentation/base/timers/timer-time-constants';

/** Whole seconds left until `endTimeMs`, never negative. */
export const remainingSecondsUntil = (endTimeMs: number, nowMs: number): number =>
  Math.max(
    Numbers.zero,
    Math.round((endTimeMs - nowMs) / TimerTimeConstants.msPerSecond),
  );

/** Whole seconds in a millisecond span, never negative. */
export const secondsFromMs = (ms: number): number =>
  Math.max(Numbers.zero, Math.round(ms / TimerTimeConstants.msPerSecond));
