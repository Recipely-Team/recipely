import { configureRecipeListStore } from '@application/recipes/list/recipe-list-store';
import type { ListRecipesUseCase } from '@application/recipes/list/list-recipes-use-case';
import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { Result } from '@core/result/result';
import type { Failure } from '@core/failure';
import { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import { CuisineKey } from '@domain/recipes/taxonomy/cuisine-key';
import { RecipeCategory } from '@domain/recipes/taxonomy/recipe-category';
import { Difficulty } from '@domain/recipes/difficulty';
import { recipePageOf } from '@application/__fixtures__/recipe-page-of';
import { RecipeOrigin } from '@domain/recipes/provenance/recipe-origin';
import type { Page } from '@domain/common/page';

const makeRecipe = (
  overrides: Partial<Parameters<typeof RecipeSummaryEntity.create>[0]> = {},
): RecipeSummaryEntity => {
  const result = RecipeSummaryEntity.create({
    photoCount: 0,
    id: 'r1',
    name: 'Stub Recipe',
    image: 'https://cdn.example.com/r1.webp',
    cuisine: CuisineKey.Italian,
    category: RecipeCategory.Dinner,
    difficulty: Difficulty.Easy,
    totalTimeMinutes: 30,
    rating: 4.5,
    moderationStatus: 'approved',
    isPublished: true,
    likeCount: 0,
    likedByMe: false,
    commentCount: 0,
    viewCount: 0,
    ...overrides,
      origin: RecipeOrigin.User,
      sourcePlatform: null,
    aiWritten: false,
  });
  if (!result.ok) throw new Error('failed to build RecipeSummaryEntity fixture');
  return result.value;
};

const makeDeferred = (): {
  promise: Promise<Result<Page<RecipeSummaryEntity>, Failure>>;
  resolve: (r: Result<Page<RecipeSummaryEntity>, Failure>) => void;
} => {
  let resolve: (r: Result<Page<RecipeSummaryEntity>, Failure>) => void = () => {};
  const promise = new Promise<Result<Page<RecipeSummaryEntity>, Failure>>((r) => {
    resolve = r;
  });
  return { promise, resolve };
};

describe('recipe-list-store', () => {
  it('starts in the idle state', () => {
    const useCase = { execute: jest.fn().mockResolvedValue(ok(recipePageOf([]))) };
    const store = configureRecipeListStore({ listRecipes: useCase as unknown as ListRecipesUseCase });

    expect(store.getState().state).toEqual({ status: 'idle' });
  });

  it('the first load from idle transitions to a bare loading state', async () => {
    const deferred = makeDeferred();
    const useCase = { execute: jest.fn().mockReturnValue(deferred.promise) };
    const store = configureRecipeListStore({ listRecipes: useCase as unknown as ListRecipesUseCase });

    const inFlight = store.getState().load();
    expect(store.getState().state).toEqual({ status: 'loading' });

    deferred.resolve(ok(recipePageOf([makeRecipe()])));
    await inFlight;

    expect(store.getState().state).toEqual({
      status: 'loaded',
      recipes: [makeRecipe()],
      query: '',
      page: 1,
      hasMore: false,
      total: 1,
    });
  });

  it('a failed first load transitions to the error state', async () => {
    const failure = new NetworkFailure('offline');
    const useCase = { execute: jest.fn().mockResolvedValue(fail(failure)) };
    const store = configureRecipeListStore({ listRecipes: useCase as unknown as ListRecipesUseCase });

    await store.getState().load();

    expect(store.getState().state).toEqual({ status: 'error', failure });
  });

  it('a second load while already loaded keeps the previous recipes visible and marks isRefreshing', async () => {
    const first = [makeRecipe({ id: 'r1' })];
    const useCase = { execute: jest.fn().mockResolvedValue(ok(recipePageOf(first))) };
    const store = configureRecipeListStore({ listRecipes: useCase as unknown as ListRecipesUseCase });

    await store.getState().load();
    expect(store.getState().state).toEqual({ status: 'loaded', recipes: first, query: '', page: 1, hasMore: false, total: first.length });

    const deferred = makeDeferred();
    useCase.execute.mockReturnValue(deferred.promise);

    const inFlight = store.getState().load({ cuisines: [CuisineKey.Turkish] });
    expect(store.getState().state).toEqual({
      status: 'loaded',
      recipes: first,
      query: '',
      page: 1,
      hasMore: false,
      total: 1,
      isRefreshing: true,
      refreshFailure: undefined,
    });

    const second = [makeRecipe({ id: 'r2' })];
    deferred.resolve(ok(recipePageOf(second)));
    await inFlight;

    expect(store.getState().state).toEqual({ status: 'loaded', recipes: second, query: '', page: 1, hasMore: false, total: second.length });
  });

  // FlatList rebuilds its rows only when `recipes` changes reference; a flag flipping must not.
  it('keeps the same recipes array while a refresh or a next page is in flight', async () => {
    const useCase = { execute: jest.fn().mockResolvedValue(ok({ ...recipePageOf([makeRecipe({ id: 'r1' })]), hasMore: true })) };
    const store = configureRecipeListStore({ listRecipes: useCase as unknown as ListRecipesUseCase });
    await store.getState().load();
    const loaded = store.getState().state;
    if (loaded.status !== 'loaded') throw new Error('not loaded');

    useCase.execute.mockReturnValue(makeDeferred().promise);
    void store.getState().loadMore();
    const loadingMore = store.getState().state;
    void store.getState().load();
    const refreshing = store.getState().state;

    expect(loadingMore.status === 'loaded' && loadingMore.recipes).toBe(loaded.recipes);
    expect(refreshing.status === 'loaded' && refreshing.recipes).toBe(loaded.recipes);
  });

  it('a failed refresh keeps the previous recipes and surfaces refreshFailure instead of blanking the screen', async () => {
    const first = [makeRecipe({ id: 'r1' })];
    const useCase = { execute: jest.fn().mockResolvedValue(ok(recipePageOf(first))) };
    const store = configureRecipeListStore({ listRecipes: useCase as unknown as ListRecipesUseCase });

    await store.getState().load();
    expect(store.getState().state).toEqual({ status: 'loaded', recipes: first, query: '', page: 1, hasMore: false, total: first.length });

    const failure = new NetworkFailure('offline');
    useCase.execute.mockResolvedValue(fail(failure));

    await store.getState().load({ cuisines: [CuisineKey.Turkish] });

    expect(store.getState().state).toEqual({
      status: 'loaded',
      recipes: first,
      query: '',
      page: 1,
      hasMore: false,
      total: 1,
      isRefreshing: false,
      refreshFailure: failure,
    });
  });

  it('a subsequent successful load after a failed refresh clears refreshFailure', async () => {
    const first = [makeRecipe({ id: 'r1' })];
    const useCase = { execute: jest.fn().mockResolvedValue(ok(recipePageOf(first))) };
    const store = configureRecipeListStore({ listRecipes: useCase as unknown as ListRecipesUseCase });

    await store.getState().load();

    const failure = new NetworkFailure('offline');
    useCase.execute.mockResolvedValueOnce(fail(failure));
    await store.getState().load({ cuisines: [CuisineKey.Turkish] });
    expect(store.getState().state).toMatchObject({ refreshFailure: failure });

    const second = [makeRecipe({ id: 'r2' })];
    useCase.execute.mockResolvedValueOnce(ok(recipePageOf(second)));
    await store.getState().load({ cuisines: [CuisineKey.Italian] });

    expect(store.getState().state).toEqual({ status: 'loaded', recipes: second, query: '', page: 1, hasMore: false, total: second.length });
  });

  it('records the search the loaded recipes answer', async () => {
    const rows = [makeRecipe({ id: 'r1' })];
    const useCase = { execute: jest.fn().mockResolvedValue(ok(recipePageOf(rows))) };
    const store = configureRecipeListStore({ listRecipes: useCase as unknown as ListRecipesUseCase });

    await store.getState().load({ search: 'kek' });

    expect(store.getState().state).toEqual({ status: 'loaded', recipes: rows, query: 'kek', page: 1, hasMore: false, total: rows.length });
  });

  it('ignores a superseded response so a slow earlier search cannot overwrite a newer one', async () => {
    const useCase = { execute: jest.fn().mockResolvedValue(ok(recipePageOf([]))) };
    const store = configureRecipeListStore({ listRecipes: useCase as unknown as ListRecipesUseCase });
    await store.getState().load();

    const slowFirst = makeDeferred();
    const fastSecond = makeDeferred();
    useCase.execute.mockReturnValueOnce(slowFirst.promise).mockReturnValueOnce(fastSecond.promise);

    const first = store.getState().load({ search: 'kek' });
    const second = store.getState().load({ search: 'kekli' });

    // Out of order on the wire: the newer query answers first.
    const newer = [makeRecipe({ id: 'newer' })];
    fastSecond.resolve(ok(recipePageOf(newer)));
    await second;

    const older = [makeRecipe({ id: 'older' })];
    slowFirst.resolve(ok(recipePageOf(older)));
    await first;

    expect(store.getState().state).toEqual({ status: 'loaded', recipes: newer, query: 'kekli', page: 1, hasMore: false, total: newer.length });
  });

  it('drops a superseded failure instead of reporting it against the newer query', async () => {
    const useCase = { execute: jest.fn().mockResolvedValue(ok(recipePageOf([]))) };
    const store = configureRecipeListStore({ listRecipes: useCase as unknown as ListRecipesUseCase });
    await store.getState().load();

    const slowFirst = makeDeferred();
    const fastSecond = makeDeferred();
    useCase.execute.mockReturnValueOnce(slowFirst.promise).mockReturnValueOnce(fastSecond.promise);

    const first = store.getState().load({ search: 'kek' });
    const second = store.getState().load({ search: 'kekli' });

    const newer = [makeRecipe({ id: 'newer' })];
    fastSecond.resolve(ok(recipePageOf(newer)));
    await second;

    slowFirst.resolve(fail(new NetworkFailure('offline')));
    await first;

    expect(store.getState().state).toEqual({ status: 'loaded', recipes: newer, query: 'kekli', page: 1, hasMore: false, total: newer.length });
  });

  describe('loadMore', () => {
    it('asks for the NEXT page and appends what comes back', async () => {
      const first = [makeRecipe({ id: 'p1' })];
      const useCase = { execute: jest.fn().mockResolvedValue(ok(recipePageOf(first, { total: 2, pageSize: 1 }))) };
      const store = configureRecipeListStore({ listRecipes: useCase as unknown as ListRecipesUseCase });
      await store.getState().load();

      const second = [makeRecipe({ id: 'p2' })];
      useCase.execute.mockResolvedValueOnce(ok(recipePageOf(second, { page: 2, pageSize: 1, total: 2 })));
      await store.getState().loadMore();

      expect(useCase.execute).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }));
      const state = store.getState().state;
      expect(state.status === 'loaded' && state.recipes.map((r) => r.id)).toEqual(['p1', 'p2']);
    });

    // Regression: a recipe published between two scrolls pushed the server's
    // page 2 back by one row, and the feed showed that row twice.
    it('a recipe published between two pages is not shown twice', async () => {
      const useCase = { execute: jest.fn().mockResolvedValue(ok(recipePageOf([makeRecipe({ id: 'p1' }), makeRecipe({ id: 'p2' })], { total: 4, pageSize: 2 }))) };
      const store = configureRecipeListStore({ listRecipes: useCase as unknown as ListRecipesUseCase });
      await store.getState().load();

      useCase.execute.mockResolvedValueOnce(ok(recipePageOf([makeRecipe({ id: 'p2' }), makeRecipe({ id: 'p3' })], { page: 2, pageSize: 2, total: 5 })));
      await store.getState().loadMore();

      const state = store.getState().state;
      expect(state.status === 'loaded' && state.recipes.map((r) => r.id)).toEqual(['p1', 'p2', 'p3']);
    });

    it('reports there is nothing left once the last page has landed', async () => {
      const useCase = { execute: jest.fn().mockResolvedValue(ok(recipePageOf([makeRecipe()]))) };
      const store = configureRecipeListStore({ listRecipes: useCase as unknown as ListRecipesUseCase });
      await store.getState().load();

      const state = store.getState().state;
      expect(state.status === 'loaded' && state.hasMore).toBe(false);
    });

    it('does nothing when the last page is already loaded', async () => {
      const useCase = { execute: jest.fn().mockResolvedValue(ok(recipePageOf([makeRecipe()]))) };
      const store = configureRecipeListStore({ listRecipes: useCase as unknown as ListRecipesUseCase });
      await store.getState().load();
      const callsAfterLoad = useCase.execute.mock.calls.length;

      await store.getState().loadMore();

      expect(useCase.execute.mock.calls.length).toBe(callsAfterLoad);
    });

    it('drops an append whose filters were replaced while it was in flight', async () => {
      const useCase = { execute: jest.fn().mockResolvedValue(ok(recipePageOf([makeRecipe({ id: 'p1' })], { total: 9, pageSize: 1 }))) };
      const store = configureRecipeListStore({ listRecipes: useCase as unknown as ListRecipesUseCase });
      await store.getState().load();

      const slowAppend = makeDeferred();
      useCase.execute.mockReturnValueOnce(slowAppend.promise);
      const appending = store.getState().loadMore();

      // A filter change lands first and answers with a different set.
      useCase.execute.mockResolvedValueOnce(ok(recipePageOf([makeRecipe({ id: 'filtered' })])));
      await store.getState().load({ cuisines: [CuisineKey.Turkish] });

      slowAppend.resolve(ok(recipePageOf([makeRecipe({ id: 'stale' })], { page: 2, pageSize: 1, total: 9 })));
      await appending;

      // The append belonged to the question the user has moved on from.
      const state = store.getState().state;
      expect(state.status === 'loaded' && state.recipes.map((r) => r.id)).toEqual(['filtered']);
    });
  });

  it('asks the same question again when the language changes, and nothing before the first load', async () => {
    const useCase = { execute: jest.fn().mockResolvedValue(ok(recipePageOf([makeRecipe()]))) };
    const store = configureRecipeListStore({ listRecipes: useCase as unknown as ListRecipesUseCase });
    await store.getState().reread();
    expect(useCase.execute).not.toHaveBeenCalled();

    await store.getState().load({ search: 'soup' });
    await store.getState().reread();

    expect(useCase.execute.mock.calls).toEqual([[{ search: 'soup' }], [{ search: 'soup' }]]);
  });
});
