import type { ApplicationStores } from '@application/di/application-stores';
import { renderComponent } from '@presentation/base/test-support/render-component';

/**
 * Mounts `hook` in the app's test providers through a probe component and
 * returns a handle whose `current` is its latest value (read it after every `act`).
 *
 * @remarks
 * - **react-test-renderer has no `renderHook`** and `@testing-library/react-native`
 *   is not installed, so each suite wrote its own probe; this is that probe once.
 * - `stores` is merged over the harness defaults, so a hook sees only the fakes
 *   the test names.
 */
export const renderHookIn = <T,>(hook: () => T, stores?: Partial<ApplicationStores>): { readonly current: T } => {
  const latest: { value: T | undefined; isSet: boolean } = { value: undefined, isSet: false };
  const Probe = (): null => {
    latest.value = hook();
    latest.isSet = true;
    return null;
  };
  renderComponent(<Probe />, stores);
  return {
    get current(): T {
      return latest.value as T;
    },
  };
};
