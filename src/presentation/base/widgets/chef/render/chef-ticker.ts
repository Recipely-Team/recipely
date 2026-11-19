import { ValueConstants } from '@core/constants';
import { ChefMotionPace } from '@presentation/base/widgets/chef/model/chef-motion-pace';

const listeners = new Set<() => void>();
let now: number = ValueConstants.zero;
let start: number | null = null;
let last = Number.NEGATIVE_INFINITY;
let handle: number | null = null;

const tick = (time: number): void => {
  if (start === null) start = time;
  if (time - last >= ChefMotionPace.frameMs) {
    last = time;
    now = time - start;
    listeners.forEach((listener) => listener());
  }
  handle = requestAnimationFrame(tick);
};

/**
 * The web chefs' one shared frame clock (an outside store for `useSyncExternalStore`).
 *
 * @remarks
 * - **One `requestAnimationFrame` loop for every chef on the page**, ticking at
 *   `ChefMotionPace`; all moving groups re-render in the same React pass instead of
 *   each group running its own loop at the screen rate.
 * - **Runs only while a moving group listens**; the loop stops with the last one.
 */
export const chefTicker = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    if (handle === null) handle = requestAnimationFrame(tick);
    return () => {
      listeners.delete(listener);
      if (listeners.size === ValueConstants.zero && handle !== null) {
        cancelAnimationFrame(handle);
        handle = null;
      }
    };
  },
  now: (): number => now,
};
