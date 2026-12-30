import type { TranslationsType } from '@presentation/i18n';
import { Numbers, TimeUnits } from '@shared-kernel/core';

/**
 * Formats a past date as a short relative "time ago" string in the active
 * locale (e.g. "just now", "5m ago", "2h ago", "3d ago"). Future dates and
 * clock skew are clamped to zero so they never render a negative duration.
 */
export const formatTimeAgo = (t: TranslationsType, date: Date): string => {
  const r = t.relativeTime;
  const seconds = Math.max(Numbers.zero, Math.floor((Date.now() - date.getTime()) / TimeUnits.millisecondsPerSecond));
  if (seconds < TimeUnits.secondsPerMinute) return r.justNow;
  const minutes = Math.floor(seconds / TimeUnits.secondsPerMinute);
  if (minutes < TimeUnits.minutesPerHour) return r.minutesAgo.replace('{n}', String(minutes));
  const hours = Math.floor(minutes / TimeUnits.minutesPerHour);
  if (hours < TimeUnits.hoursPerDay) return r.hoursAgo.replace('{n}', String(hours));
  const days = Math.floor(hours / TimeUnits.hoursPerDay);
  return r.daysAgo.replace('{n}', String(days));
};
