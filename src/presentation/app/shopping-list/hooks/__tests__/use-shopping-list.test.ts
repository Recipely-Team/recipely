/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useFocusEffect: (run: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(run, [run]),
}));
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn(), showSuccessToast: jest.fn() }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { StoreStatus } from '@application/store/store-status';
import { shoppingItemOf } from '@application/shopping/__fixtures__/shopping-fixtures';
import type { ApplicationStores } from '@application/di/application-stores';
import { RoutePaths } from '@presentation/base/constants';
import { toastStore } from '@presentation/base/feedback/toast-store';
import { showErrorToast, showSuccessToast } from '@presentation/base/feedback/show-toast';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { ShoppingConfirm } from '@presentation/app/shopping-list/model/shopping-confirm';
import { useShoppingList } from '@presentation/app/shopping-list/hooks/use-shopping-list';

const BREAD = shoppingItemOf({ id: 'a', label: 'ekmek' });
const MILK = shoppingItemOf({ id: 'b', label: 'süt', checked: true });
const offline = new NetworkFailure('offline');

const mount = (list: unknown = { status: StoreStatus.Loaded, items: [BREAD, MILK] }) => {
  const actions = {
    load: jest.fn(async () => undefined),
    refresh: jest.fn(async () => null as unknown),
    loadMore: jest.fn(async () => undefined),
    setChecked: jest.fn(async () => ok(undefined) as unknown),
    remove: jest.fn(async () => ok(undefined) as unknown),
    addDrafts: jest.fn(async () => ok(undefined) as unknown),
    clearChecked: jest.fn(async () => ok(1) as unknown),
    clearAll: jest.fn(async () => ok(2) as unknown),
  };
  const shoppingListStore = createStore(() => ({ list, isRefreshing: false, ...actions }));
  const hook = renderHookIn(useShoppingList, { shoppingListStore } as unknown as Partial<ApplicationStores>);
  return { hook, actions };
};

describe('useShoppingList', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    toastStore.setState({ toasts: [] });
    mockRouter.canGoBack.mockReturnValue(true);
  });

  describe('opening the page', () => {
    it('loads a list that has not loaded, and only refreshes one that has', () => {
      const cold = mount({ status: StoreStatus.Loading });
      const warm = mount();

      expect(cold.actions.load).toHaveBeenCalled();
      expect(cold.actions.refresh).not.toHaveBeenCalled();
      expect(warm.actions.refresh).toHaveBeenCalled();
      expect(warm.actions.load).not.toHaveBeenCalled();
    });

    it('counts the ticked lines and lists the open lines before the completed ones', () => {
      const { hook } = mount();

      expect(hook.current.checkedCount).toBe(1);
      expect(hook.current.items).toHaveLength(2);
      expect(hook.current.rows.map((row) => row.kind)).toEqual(['heading', 'item', 'heading', 'item']);
    });

    it('has no lines while the list loads', () => {
      const { hook } = mount({ status: StoreStatus.Loading });

      expect(hook.current.items).toEqual([]);
      expect(hook.current.checkedCount).toBe(0);
    });
  });

  describe('ticking a line', () => {
    it('flips it and stays quiet when it saved', async () => {
      const { hook, actions } = mount();

      await act(async () => hook.current.onToggle(BREAD));

      expect(actions.setChecked).toHaveBeenCalledWith(BREAD, true);
      expect(showErrorToast).not.toHaveBeenCalled();
    });

    it('unticks a ticked line, and tells the user when it could not be saved', async () => {
      const { hook, actions } = mount();
      actions.setChecked.mockResolvedValue(fail(offline));

      await act(async () => hook.current.onToggle(MILK));

      expect(actions.setChecked).toHaveBeenCalledWith(MILK, false);
      expect(showErrorToast).toHaveBeenCalledWith(offline);
    });
  });

  describe('removing a line', () => {
    it('offers an undo that puts the same line back', async () => {
      const { hook, actions } = mount();

      await act(async () => hook.current.onRemove(BREAD));
      const [toast] = toastStore.getState().toasts;
      expect(toast?.message).toContain('ekmek');
      await act(async () => toast?.onAction?.());

      expect(actions.addDrafts).toHaveBeenCalledWith([BREAD.toDraft()]);
    });

    it('tells the user when the undo itself fails', async () => {
      const { hook, actions } = mount();
      actions.addDrafts.mockResolvedValue(fail(offline));

      await act(async () => hook.current.onRemove(BREAD));
      await act(async () => toastStore.getState().toasts[0]?.onAction?.());

      expect(showErrorToast).toHaveBeenCalledWith(offline);
    });

    it('offers no undo when the removal failed, and says why', async () => {
      const { hook, actions } = mount();
      actions.remove.mockResolvedValue(fail(offline));

      await act(async () => hook.current.onRemove(BREAD));

      expect(showErrorToast).toHaveBeenCalledWith(offline);
      expect(toastStore.getState().toasts).toEqual([]);
    });
  });

  describe('clearing', () => {
    it('does nothing when no question is open', () => {
      const { hook, actions } = mount();

      act(() => hook.current.onConfirm());

      expect(actions.clearChecked).not.toHaveBeenCalled();
      expect(actions.clearAll).not.toHaveBeenCalled();
    });

    it('clears only the ticked lines, closes the question and reports how many', async () => {
      const { hook, actions } = mount();
      act(() => hook.current.onAskConfirm(ShoppingConfirm.ClearChecked));
      expect(hook.current.confirm).toBe(ShoppingConfirm.ClearChecked);

      await act(async () => hook.current.onConfirm());

      expect(actions.clearChecked).toHaveBeenCalled();
      expect(actions.clearAll).not.toHaveBeenCalled();
      expect(showSuccessToast).toHaveBeenCalledWith(expect.stringContaining('1'));
      expect(hook.current.confirm).toBeNull();
      expect(hook.current.isConfirming).toBe(false);
    });

    it('clears everything on the second question', async () => {
      const { hook, actions } = mount();
      act(() => hook.current.onAskConfirm(ShoppingConfirm.ClearAll));

      await act(async () => hook.current.onConfirm());

      expect(actions.clearAll).toHaveBeenCalled();
      expect(showSuccessToast).toHaveBeenCalledWith(expect.stringContaining('2'));
    });

    it('closes the question and reports the failure rather than a success', async () => {
      const { hook, actions } = mount();
      actions.clearAll.mockResolvedValue(fail(offline));
      act(() => hook.current.onAskConfirm(ShoppingConfirm.ClearAll));

      await act(async () => hook.current.onConfirm());

      expect(showErrorToast).toHaveBeenCalledWith(offline);
      expect(showSuccessToast).not.toHaveBeenCalled();
      expect(hook.current.confirm).toBeNull();
    });

    it('can be dismissed without clearing anything', () => {
      const { hook, actions } = mount();
      act(() => hook.current.onAskConfirm(ShoppingConfirm.ClearAll));

      act(() => hook.current.onCloseConfirm());

      expect(hook.current.confirm).toBeNull();
      expect(actions.clearAll).not.toHaveBeenCalled();
    });
  });

  describe('refreshing and paging', () => {
    it('reports a failed pull-to-refresh and stays quiet when it worked', async () => {
      const { hook, actions } = mount();

      await act(async () => hook.current.onRefresh());
      expect(showErrorToast).not.toHaveBeenCalled();

      actions.refresh.mockResolvedValue(offline);
      await act(async () => hook.current.onRefresh());
      expect(showErrorToast).toHaveBeenCalledWith(offline);
    });

    it('retries the load and loads the next page', () => {
      const { hook, actions } = mount({ status: StoreStatus.Error, failure: offline });
      actions.load.mockClear();

      hook.current.onRetry();
      hook.current.onEndReached();

      expect(actions.load).toHaveBeenCalledTimes(1);
      expect(actions.loadMore).toHaveBeenCalledTimes(1);
    });
  });

  describe('going back', () => {
    it('goes back when it can, and to the profile when the page was opened cold', () => {
      const { hook } = mount();

      hook.current.onBack();
      expect(mockRouter.back).toHaveBeenCalled();

      mockRouter.canGoBack.mockReturnValue(false);
      hook.current.onBack();
      expect(mockRouter.replace).toHaveBeenCalledWith(RoutePaths.profile);
    });
  });
});
