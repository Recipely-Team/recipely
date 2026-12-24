/** A Monday mid-morning in UTC: far from a month, year or DST edge in any time zone. */
const PINNED_NOW = '2026-10-12T10:00:00.000Z';

const DATE_ONLY = {
  doNotFake: ['hrtime', 'nextTick', 'performance', 'queueMicrotask', 'requestAnimationFrame', 'cancelAnimationFrame', 'requestIdleCallback', 'cancelIdleCallback', 'setImmediate', 'clearImmediate', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout'],
} as const;

/** The pinned instant, for a test that installs its own fake timers and still wants this day. */
export const pinnedNow = (): Date => new Date(PINNED_NOW);

/** Puts the date-only pin back after a test's own `jest.useFakeTimers()` section. */
export const restorePinnedDate = (): void => {
  jest.useRealTimers();
  jest.useFakeTimers({ now: pinnedNow(), ...DATE_ONLY, doNotFake: [...DATE_ONLY.doNotFake] });
};

/**
 * Pins the clock a test file reads (`Date`, `Date.now()`, `CalendarDate.today()`) and leaves every timer real.
 *
 * @remarks
 * - **Why a pin.** A test that reads the wall clock passes today and fails the day a
 *   boundary (midnight, a month end, DST) falls inside it; the pinned day is the same on every run.
 * - **Only `Date` is faked**: promises, `setTimeout` and animation frames keep working, so an async
 *   test needs no change. A file that wants to advance time calls `jest.useFakeTimers({ now: pinnedNow() })`
 *   itself and `restorePinnedDate()` afterwards.
 * - **Call it at the top of the file**, below the imports: a module-level `CalendarDate.today()`
 *   is evaluated as the file loads, before any hook runs.
 */
export const pinDate = (): void => {
  restorePinnedDate();
  afterAll(() => {
    jest.useRealTimers();
  });
};
