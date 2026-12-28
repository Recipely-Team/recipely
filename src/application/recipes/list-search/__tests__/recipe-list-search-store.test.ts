import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { StoreStatus } from '@application/store/store-status';
import { loadedItems } from '@application/store/paging/loaded-items';
import { recipePageOf } from '@application/__fixtures__/recipe-page-of';
import { recipeSummaryOf } from '@application/__fixtures__/recipe-summary-of';
import { RecipeListScope } from '@application/recipes/list-search/recipe-list-scope';
import { configureRecipeListSearchStore } from '@application/recipes/list-search/recipe-list-search-store';

const page = (ids: string[], over: Parameters<typeof recipePageOf>[1] = {}) => ok(recipePageOf(ids.map((id) => recipeSummaryOf(id)), over));
const setup = () => {
  const fetch = jest.fn();
  const onFound = jest.fn();
  const store = configureRecipeListSearchStore({ fetch, onFound });
  return { fetch, onFound, store, ids: () => loadedItems(store.getState().results).map((recipe) => recipe.id) };
};

describe('recipeListSearchStore', () => {
  it('searches one list on the server and pages with the same words', async () => {
    const { fetch, onFound, store, ids } = setup();
    fetch.mockResolvedValueOnce(page(['a', 'b'], { total: 3, pageSize: 2 })).mockResolvedValueOnce(page(['c'], { page: 2, total: 3, pageSize: 2 }));

    await store.getState().search(RecipeListScope.Saved, 'chicken');
    await store.getState().loadMore();

    expect(fetch).toHaveBeenLastCalledWith(RecipeListScope.Saved, 'chicken', 2);
    expect(ids()).toEqual(['a', 'b', 'c']);
    expect(onFound).toHaveBeenLastCalledWith(RecipeListScope.Saved, ['a', 'b', 'c']);
  });

  it('drops the answer to words that were typed over', async () => {
    const { fetch, store, ids } = setup();
    let answerFirst: (value: unknown) => void = () => undefined;
    fetch.mockReturnValueOnce(new Promise((resolve) => { answerFirst = resolve; })).mockResolvedValueOnce(page(['rice']));
    const first = store.getState().search(RecipeListScope.Saved, 'r');
    await store.getState().search(RecipeListScope.Saved, 'rice');

    answerFirst(page(['old']));
    await first;

    expect(ids()).toEqual(['rice']);
  });

  it('keeps the rows on screen while the same search runs again', async () => {
    const { fetch, store, ids } = setup();
    fetch.mockResolvedValueOnce(page(['a'])).mockResolvedValueOnce(fail(new NetworkFailure('offline')));
    await store.getState().search('c1', 'egg');

    expect(await store.getState().refresh()).toBeInstanceOf(NetworkFailure);

    expect(ids()).toEqual(['a']);
  });

  it('says why when a search fails, and finds nothing to report as saved', async () => {
    const { fetch, onFound, store } = setup();
    fetch.mockResolvedValueOnce(fail(new NetworkFailure('offline')));

    await store.getState().search(RecipeListScope.Saved, 'egg');

    expect(store.getState().results).toMatchObject({ status: StoreStatus.Error });
    expect(onFound).not.toHaveBeenCalled();
  });

  it('takes out a row that left the list, and forgets everything on clear', async () => {
    const { fetch, store, ids } = setup();
    fetch.mockResolvedValueOnce(page(['a', 'b']));
    await store.getState().search(RecipeListScope.Liked, 'egg');

    store.getState().drop('a');
    expect(ids()).toEqual(['b']);

    store.getState().clear();
    expect(store.getState()).toMatchObject({ listId: null, term: '', results: { status: StoreStatus.Idle } });
    expect(await store.getState().refresh()).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('has nothing to refresh before a search', async () => {
    const { fetch, store } = setup();

    expect(await store.getState().refresh()).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('searching the same words again is a refresh, not a skeleton', async () => {
    const { fetch, store, ids } = setup();
    fetch.mockResolvedValueOnce(page(['a'])).mockResolvedValueOnce(page(['b', 'a']));
    await store.getState().search(RecipeListScope.Saved, 'egg');
    const statuses: string[] = [];
    store.subscribe((state) => statuses.push(state.results.status));

    await store.getState().search(RecipeListScope.Saved, 'egg');

    expect(statuses).not.toContain(StoreStatus.Loading);
    expect(ids()).toEqual(['b', 'a']);
  });
});
