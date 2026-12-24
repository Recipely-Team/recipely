import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { StoreStatus } from '@application/store/store-status';
import type { ApplicationStores } from '@application/di/application-stores';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { TabType } from '@presentation/app/my-recipes/model/tab-type';
import { useMyRecipesPaging } from '@presentation/app/my-recipes/hooks/use-my-recipes-paging';

const loaded = (total: number, extra: Record<string, unknown> = {}) => ({ status: StoreStatus.Loaded, items: [], total, ...extra });

const mount = (tab: TabType, lists: { saved?: unknown; liked?: unknown; mine?: unknown } = {}) => {
  const loadMoreSaved = jest.fn();
  const loadMoreLiked = jest.fn();
  const loadMoreMine = jest.fn();
  const stores = {
    savedRecipesStore: createStore(() => ({ saved: lists.saved ?? loaded(3), loadMoreSaved })),
    likedRecipesStore: createStore(() => ({ liked: lists.liked ?? loaded(5), loadMoreLiked })),
    myRecipesStore: createStore(() => ({ mine: lists.mine ?? loaded(7), loadMoreMine })),
  };
  const hook = renderHookIn(() => useMyRecipesPaging(tab), stores as unknown as Partial<ApplicationStores>);
  return { hook, loadMoreSaved, loadMoreLiked, loadMoreMine };
};

describe('useMyRecipesPaging', () => {
  it('counts each tab from its own list', () => {
    expect(mount(TabType.Saved).hook.current.totals).toEqual({ saved: 3, liked: 5, created: 7 });
  });

  it('counts a list that has not loaded as empty rather than as unknown', () => {
    const { hook } = mount(TabType.Saved, { saved: { status: StoreStatus.Loading }, liked: { status: StoreStatus.Error } });

    expect(hook.current.totals).toEqual({ saved: 0, liked: 0, created: 7 });
  });

  it.each([
    [TabType.Saved, 'loadMoreSaved'],
    [TabType.Liked, 'loadMoreLiked'],
    [TabType.Created, 'loadMoreMine'],
  ] as const)('loads the next page of the %s tab only', (tab, loader) => {
    const spies = mount(tab);

    spies.hook.current.onItemsEndReached();

    const called = (['loadMoreSaved', 'loadMoreLiked', 'loadMoreMine'] as const).filter((name) => spies[name].mock.calls.length > 0);
    expect(called).toEqual([loader]);
  });

  it('asks for no page on the drafts tab, which has no paged list', () => {
    const spies = mount(TabType.Drafts);

    spies.hook.current.onItemsEndReached();

    expect(spies.loadMoreSaved).not.toHaveBeenCalled();
    expect(spies.loadMoreLiked).not.toHaveBeenCalled();
    expect(spies.loadMoreMine).not.toHaveBeenCalled();
    expect(spies.hook.current.itemsFooter).toEqual({ isLoadingMoreItems: false, itemsMoreFailure: null });
  });

  it('shows the spinner of the page that is loading in the shown tab', () => {
    const { hook } = mount(TabType.Liked, { liked: loaded(5, { isLoadingMore: true }), saved: loaded(3, { isLoadingMore: false }) });

    expect(hook.current.itemsFooter).toEqual({ isLoadingMoreItems: true, itemsMoreFailure: null });
  });

  it('carries why the last next page failed so the footer can offer a retry', () => {
    const failure = new NetworkFailure('offline');
    const { hook } = mount(TabType.Created, { mine: loaded(7, { moreFailure: failure }) });

    expect(hook.current.itemsFooter.itemsMoreFailure).toBe(failure);
  });

  it('has no footer while the shown list has not loaded', () => {
    const { hook } = mount(TabType.Saved, { saved: { status: StoreStatus.Loading } });

    expect(hook.current.itemsFooter).toEqual({ isLoadingMoreItems: false, itemsMoreFailure: null });
  });
});
