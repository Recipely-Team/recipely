/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('expo-router', () => ({
  useFocusEffect: (run: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(run),
}));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import type { ApplicationStores } from '@application/di/application-stores';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useBlockedPeople } from '@presentation/app/blocked/hooks/use-blocked-people';

const mount = (load: () => Promise<void>, loadMore: () => Promise<void> = async () => undefined): ReturnType<typeof renderHookIn<ReturnType<typeof useBlockedPeople>>> => {
  const blocksStore = createStore(() => ({ people: [], load, loadMore, unblock: async () => null }));
  return renderHookIn(() => useBlockedPeople(), { blocksStore } as unknown as Partial<ApplicationStores>);
};

describe('useBlockedPeople', () => {
  it('loads the list each time the page gains focus', () => {
    const load = jest.fn(async () => undefined);

    mount(load);

    expect(load).toHaveBeenCalledTimes(1);
  });

  it('retries the load from the error state', () => {
    const load = jest.fn(async () => undefined);
    const hook = mount(load);

    hook.current.onRetry();

    expect(load).toHaveBeenCalledTimes(2);
  });

  it('shows the pull-to-refresh spinner until the reload finishes', async () => {
    let finish: () => void = () => undefined;
    const load = jest.fn().mockResolvedValueOnce(undefined).mockImplementationOnce(() => new Promise<void>((resolve) => { finish = resolve; }));
    const hook = mount(load);

    act(() => hook.current.onRefresh());
    expect(hook.current.isPullRefreshing).toBe(true);
    await act(async () => {
      finish();
    });

    expect(hook.current.isPullRefreshing).toBe(false);
  });

  it('asks for the next page when the list is scrolled to its end', () => {
    const loadMore = jest.fn(async () => undefined);
    const hook = mount(async () => undefined, loadMore);

    hook.current.onEndReached();

    expect(loadMore).toHaveBeenCalledTimes(1);
  });
});
