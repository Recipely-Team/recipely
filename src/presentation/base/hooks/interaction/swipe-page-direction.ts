import { Numbers } from '@shared-kernel/core';

/**
 * The page a horizontal swipe of `dx` points asks for: +1 forward, -1 back.
 * Forward is the reading direction — a left swipe in a left-to-right layout,
 * a right swipe in a right-to-left one (Arabic), as the rest of the UI mirrors.
 */
export const swipePageDirection = (dx: number, isRTL: boolean): number => {
  const isForward = isRTL ? dx > Numbers.zero : dx < Numbers.zero;
  return isForward ? Numbers.one : Numbers.minusOne;
};
