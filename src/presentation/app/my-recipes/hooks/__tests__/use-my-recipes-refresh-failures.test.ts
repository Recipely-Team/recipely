/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn() }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import type { Failure } from '@shared-kernel/core';
import { NetworkFailure } from '@core/failure';
import type { ApplicationStores } from '@application/di/application-stores';
import { showErrorToast } from '@presentation/base/feedback/show-toast';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { TabType } from '@presentation/app/my-recipes/model/tab-type';
import { useMyRecipesRefresh } from '@presentation/app/my-recipes/hooks/use-my-recipes-refresh';

const mount = (tab: TabType, answer: Failure | null, refreshSearch: (() => Promise<Failure | null>) | null = null) => {
  const load = () => jest.fn(async () => answer);
  const loads = { loadSaved: load(), loadLiked: load(), loadMine: load(), loadDrafts: load() };
  const stores = {
    savedRecipesStore: createStore(() => ({ loadSaved: loads.loadSaved })),
    likedRecipesStore: createStore(() => ({ loadLiked: loads.loadLiked })),
    myRecipesStore: createStore(() => ({ loadMine: loads.loadMine })),
    draftsStore: createStore(() => ({ loadDrafts: loads.loadDrafts })),
  } as unknown as Partial<ApplicationStores>;
  return { hook: renderHookIn(() => useMyRecipesRefresh(tab, refreshSearch), stores), loads };
};

const TABS = [
  [TabType.Saved, 'loadSaved'],
  [TabType.Liked, 'loadLiked'],
  [TabType.Created, 'loadMine'],
  [TabType.Drafts, 'loadDrafts'],
] as const;

describe('useMyRecipesRefresh', () => {
  beforeEach(() => jest.clearAllMocks());

  it.each([[null, 0], [new NetworkFailure('offline'), 1]])('while searching, a pull runs the search again instead of the tab (%p)', async (answer, toasts) => {
    const refreshSearch = jest.fn(async () => answer);
    const { hook, loads } = mount(TabType.Saved, null, refreshSearch);

    await act(async () => hook.current.onRefresh());

    expect(refreshSearch).toHaveBeenCalledTimes(1);
    expect(loads.loadSaved).not.toHaveBeenCalled();
    expect(showErrorToast).toHaveBeenCalledTimes(toasts);
    expect(hook.current.isRefreshing).toBe(false);
  });

  it.each(TABS)('on the %s tab a pull reloads only that tab, and the spinner stops', async (tab, loader) => {
    const { hook, loads } = mount(tab, null);

    await act(async () => hook.current.onRefresh());

    expect(loads[loader]).toHaveBeenCalledTimes(1);
    const others = Object.entries(loads).filter(([name]) => name !== loader);
    expect(others.every(([, fn]) => fn.mock.calls.length === 0)).toBe(true);
    expect(hook.current.isRefreshing).toBe(false);
    expect(showErrorToast).not.toHaveBeenCalled();
  });

  it.each(TABS)('on the %s tab a failed reload tells the user', async (tab) => {
    const failure = new NetworkFailure('offline');
    const { hook } = mount(tab, failure);

    await act(async () => hook.current.onRefresh());

    expect(showErrorToast).toHaveBeenCalledWith(failure);
    expect(hook.current.isRefreshing).toBe(false);
  });

  it('shows the spinner while the reload is in flight', async () => {
    let finish: (failure: Failure | null) => void = () => undefined;
    const { hook, loads } = mount(TabType.Saved, null);
    loads.loadSaved.mockImplementation(() => new Promise<Failure | null>((resolve) => { finish = resolve; }));

    act(() => hook.current.onRefresh());
    expect(hook.current.isRefreshing).toBe(true);
    await act(async () => finish(null));

    expect(hook.current.isRefreshing).toBe(false);
  });

  it('stops the spinner even when the reload throws', async () => {
    const { hook, loads } = mount(TabType.Created, null);
    loads.loadMine.mockRejectedValue(new Error('boom'));

    await act(async () => hook.current.onRefresh());

    expect(hook.current.isRefreshing).toBe(false);
  });
});
