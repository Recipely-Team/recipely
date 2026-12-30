/** Formats a second count as zero-padded MM:SS (e.g. 90 → "01:30"). */
import { Numbers, TimeUnits } from '@shared-kernel/core';
import { ClockFormat } from '@presentation/base/utils/clock-format';

export const formatTimer = (totalSeconds: number): string => {
  const safe = Math.max(Numbers.zero, Math.floor(totalSeconds));
  const m = Math.floor(safe / TimeUnits.secondsPerMinute);
  const s = safe % TimeUnits.secondsPerMinute;
  return `${String(m).padStart(ClockFormat.digits, ClockFormat.pad)}:${String(s).padStart(ClockFormat.digits, ClockFormat.pad)}`;
};
