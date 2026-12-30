import { Numbers } from '@shared-kernel/core';

let open = Numbers.zero;

/**
 * Whether this app instance has an Instagram login open right now — so the
 * return route can tell Android's copy of a link the auth session is already
 * finishing (in flight) from one that reached a freshly started app with no
 * session behind it (a cold start), whose code must not be finalized twice
 * and is reported as "didn't finish" instead.
 */
export const InstagramLoginInFlight = {
  begin: (): void => {
    open += Numbers.one;
  },
  end: (): void => {
    open = Math.max(Numbers.zero, open - Numbers.one);
  },
  get isOpen(): boolean {
    return open > Numbers.zero;
  },
};
