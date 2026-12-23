import { configureRecipeListStore } from '@application/recipes/list/recipe-list-store';
import type { ListRecipesUseCase } from '@application/recipes/list/list-recipes-use-case';
import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { StoreStatus } from '@application/store/store-status';
import { recipePageOf } from '@application/__fixtures__/recipe-page-of';
import { recipeSummaryOf } from '@application/__fixtures__/recipe-summary-of';

const storeWith = (...answers: unknown[]) => {
  const execute = jest.fn();
  answers.forEach((a) => execute.mockResolvedValueOnce(a));
  const store = configureRecipeListStore({ listRecipes: { execute } as unknown as ListRecipesUseCase });
  return { store, execute };
};

describe('recipe-list-store: appending a page', () => {
  it('keeps the rows on screen and records the failure when the next page cannot be read', async () => {
    const { store } = storeWith(ok(recipePageOf([recipeSummaryOf('a')], { total: 40, pageSize: 1 })), fail(new NetworkFailure('offline')));
    await store.getState().load();

    await store.getState().loadMore();

    const state = store.getState().state;
    expect(state.status === StoreStatus.Loaded && [state.recipes.length, state.isLoadingMore, state.refreshFailure instanceof NetworkFailure]).toEqual([1, false, true]);
  });

  it('ignores a next page that answers after the list was reset to something else', async () => {
    const { store } = storeWith(ok(recipePageOf([recipeSummaryOf('a')], { total: 40, pageSize: 1 })), ok(recipePageOf([recipeSummaryOf('b')], { page: 2, total: 40, pageSize: 1 })));
    await store.getState().load();

    const pending = store.getState().loadMore();
    store.setState({ state: { status: StoreStatus.Idle } });
    await pending;

    expect(store.getState().state.status).toBe(StoreStatus.Idle);
  });

  it('does not append twice while a page is already on its way', async () => {
    const { store, execute } = storeWith(ok(recipePageOf([recipeSummaryOf('a')], { total: 40, pageSize: 1 })), ok(recipePageOf([recipeSummaryOf('b')], { page: 2, total: 40, pageSize: 1 })));
    await store.getState().load();

    await Promise.all([store.getState().loadMore(), store.getState().loadMore()]);

    expect(execute).toHaveBeenCalledTimes(2);
  });
});

describe('recipe-list-store: removing a recipe', () => {
  it('takes the row out of a loaded list', async () => {
    const { store } = storeWith(ok(recipePageOf([recipeSummaryOf('a'), recipeSummaryOf('b')])));
    await store.getState().load();

    store.getState().remove('a');

    const state = store.getState().state;
    expect(state.status === StoreStatus.Loaded && state.recipes.map((r) => r.id)).toEqual(['b']);
  });

  it('leaves a list that is not loaded alone', () => {
    const { store } = storeWith();

    store.getState().remove('a');

    expect(store.getState().state.status).toBe(StoreStatus.Idle);
  });
});
