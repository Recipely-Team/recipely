import { useReducer } from 'react';
import { act } from 'react-test-renderer';
import { ValueConstants } from '@core/constants';
import type { ApplicationStores } from '@application/di/application-stores';
import { renderComponent } from '@presentation/base/test-support/render-component';

/**
 * Mounts the given hook in the app's test providers through a probe component and
 * returns a handle whose `current` is its latest value (read it after every
 * `act`) and whose `rerender` renders it again — for a hook that reads a
 * variable the test changed — and `unmount` tears it down, to see its cleanups run.
 *
 * @remarks
 * - **react-test-renderer has no `renderHook`** and `@testing-library/react-native`
 *   is not installed, so each suite wrote its own probe; this is that probe once.
 * - `stores` is merged over the harness defaults, so a hook sees only the fakes
 *   the test names.
 */
export const renderHookIn = <T,>(hook: () => T, stores?: Partial<ApplicationStores>): { readonly current: T; readonly rerender: () => void; readonly unmount: () => void } => {
  const latest: { value: T | undefined; bump: () => void } = { value: undefined, bump: () => undefined };
  const Probe = (): null => {
    const [, bump] = useReducer((n: number) => n + ValueConstants.one, ValueConstants.zero);
    latest.bump = bump;
    latest.value = hook();
    return null;
  };
  const { renderer } = renderComponent(<Probe />, stores);
  return {
    get current(): T {
      return latest.value as T;
    },
    rerender: () => act(() => latest.bump()),
    unmount: () => act(() => renderer.unmount()),
  };
};
