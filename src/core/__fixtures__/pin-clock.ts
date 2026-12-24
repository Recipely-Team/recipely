/**
 * Freezes `Date` (and only `Date`) at `now`, so a test that builds expiry times, deadlines or
 * "today" never depends on the wall clock — and never flakes across midnight.
 *
 * @remarks
 * - **Timers stay real.** Only the date is pinned, so awaited promises, `setTimeout` waits and
 *   interval-driven code behave as they do without it; a test that wants to drive timers calls
 *   `jest.useFakeTimers` itself.
 * - **Pair it with `jest.useRealTimers()`** in `afterEach`.
 */
export const pinClock = (now: Date): void => {
  jest.useFakeTimers({
    now,
    doNotFake: [
      'hrtime', 'nextTick', 'performance', 'queueMicrotask', 'requestAnimationFrame', 'cancelAnimationFrame',
      'requestIdleCallback', 'cancelIdleCallback', 'setImmediate', 'clearImmediate', 'setInterval', 'clearInterval',
      'setTimeout', 'clearTimeout',
    ],
  });
};
