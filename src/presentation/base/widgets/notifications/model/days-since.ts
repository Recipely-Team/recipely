import { Numbers, TimeUnits } from '@shared-kernel/core';

/** Whole days since `createdAt`, never negative (a clock behind the server's reads as today). */
export const daysSince = (createdAt: Date): number =>
  Math.max(Numbers.zero, Math.floor((Date.now() - createdAt.getTime()) / TimeUnits.millisecondsPerDay));
