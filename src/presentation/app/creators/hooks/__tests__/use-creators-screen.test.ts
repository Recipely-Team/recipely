/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { push: jest.fn() };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useFocusEffect: (run: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(run, [run]),
}));
const mockLayout = { isExpanded: false, width: 400 };
jest.mock('@presentation/base/responsive/use-layout', () => ({ useLayout: () => mockLayout }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { StoreStatus } from '@application/store/store-status';
import type { ApplicationStores } from '@application/di/application-stores';
import { RoutePaths } from '@presentation/base/constants';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useCreatorsScreen } from '@presentation/app/creators/hooks/use-creators-screen';

const mount = (creators: unknown = { status: StoreStatus.Idle }) => {
  const actions = {
    load: jest.fn(async () => undefined),
    refresh: jest.fn(async () => undefined),
    loadMore: jest.fn(async () => undefined),
  };
  const creatorsStore = createStore(() => ({ creators, ...actions }));
  const hook = renderHookIn(useCreatorsScreen, { creatorsStore } as unknown as Partial<ApplicationStores>);
  return { hook, ...actions };
};

const LOADED = { status: StoreStatus.Loaded, items: [{ id: 'u1' }], total: 1, isLoadingMore: false };

describe('useCreatorsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLayout.isExpanded = false;
    mockLayout.width = 400;
  });

  describe('when the page is focused', () => {
    it('loads the creators the first time', () => {
      const { load, refresh } = mount();

      expect(load).toHaveBeenCalledTimes(1);
      expect(refresh).not.toHaveBeenCalled();
    });

    it('refreshes quietly when it already has creators to show', () => {
      const { load, refresh, hook } = mount(LOADED);

      expect(refresh).toHaveBeenCalledTimes(1);
      expect(load).not.toHaveBeenCalled();
      expect(hook.current.creators).toEqual([{ id: 'u1' }]);
    });
  });

  it('shows the spinner of a pull until the refresh settles', async () => {
    let finish: () => void = () => undefined;
    const { hook, refresh } = mount(LOADED);
    refresh.mockImplementation(() => new Promise<undefined>((resolve) => { finish = () => resolve(undefined); }));

    act(() => hook.current.onRefresh());
    expect(hook.current.isPullRefreshing).toBe(true);
    await act(async () => finish());

    expect(hook.current.isPullRefreshing).toBe(false);
  });

  it('loads the next page at the end of the list, and reports it while it loads', () => {
    const { hook, loadMore } = mount({ ...LOADED, isLoadingMore: true });

    hook.current.onEndReached();

    expect(loadMore).toHaveBeenCalledTimes(1);
    expect(hook.current.isLoadingMore).toBe(true);
  });

  it('is not loading more before anything has loaded', () => {
    expect(mount().hook.current.isLoadingMore).toBe(false);
  });

  it('opens a creator by their address', () => {
    const { hook } = mount(LOADED);

    hook.current.onOpenCreator('ayseusta');

    expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.creatorProfile('ayseusta'));
  });

  it('lays out two columns on a phone, and at least as many on a wide window', () => {
    const phone = mount().hook.current.columns;
    mockLayout.isExpanded = true;
    mockLayout.width = 1600;
    const wide = mount().hook.current;

    expect(phone).toBe(2);
    expect(wide.columns).toBeGreaterThanOrEqual(2);
  });
});
