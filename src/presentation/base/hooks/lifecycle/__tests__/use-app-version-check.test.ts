import { AppState, type AppStateStatus } from 'react-native';
import { createStore } from 'zustand/vanilla';
import type { ApplicationStores } from '@application/di/application-stores';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useAppVersionCheck } from '@presentation/base/hooks/lifecycle/use-app-version-check';

describe('useAppVersionCheck', () => {
  let changeListeners: ((next: AppStateStatus) => void)[];
  let removeListener: jest.Mock;
  let check: jest.Mock;

  const mount = (): ReturnType<typeof renderHookIn<void>> =>
    renderHookIn(() => useAppVersionCheck(), { appVersionStore: createStore(() => ({ check })) } as unknown as Partial<ApplicationStores>);

  beforeEach(() => {
    changeListeners = [];
    removeListener = jest.fn();
    check = jest.fn(async () => undefined);
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      changeListeners.push(listener);
      return { remove: removeListener };
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('checks the version once when the app opens', () => {
    mount();

    expect(check).toHaveBeenCalledTimes(1);
  });

  it('checks again each time the app returns to the foreground', () => {
    mount();

    changeListeners.forEach((listener) => listener('active'));

    expect(check).toHaveBeenCalledTimes(2);
  });

  it('does not check when the app goes to the background or becomes inactive', () => {
    mount();

    changeListeners.forEach((listener) => listener('background'));
    changeListeners.forEach((listener) => listener('inactive'));

    expect(check).toHaveBeenCalledTimes(1);
  });

  it('stops listening when it unmounts', () => {
    const hook = mount();

    hook.unmount();

    expect(removeListener).toHaveBeenCalledTimes(1);
  });
});
