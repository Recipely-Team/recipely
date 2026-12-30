import { configureTrendingRecipesStore } from '@application/recipes/trending/trending-recipes-store';
import type { ListTrendingRecipesUseCase } from '@application/recipes/trending/list-trending-recipes-use-case';
import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { Result } from '@core/result/result';
import type { Failure } from '@core/failure';
import { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import { CuisineKey } from '@domain/recipes/taxonomy/cuisine-key';
import { RecipeCategory } from '@domain/recipes/taxonomy/recipe-category';
import { Difficulty } from '@domain/recipes/difficulty';
import { RecipeOrigin } from '@domain/recipes/provenance/recipe-origin';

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

const makeUseCase = (
  result: Result<RecipeSummaryEntity[], Failure>,
): { execute: jest.Mock } => ({
  execute: jest.fn().mockResolvedValue(result),
});

describe('trending-recipes-store', () => {
  it('starts in the idle state', () => {
    const useCase = makeUseCase(ok([]));
    const store = configureTrendingRecipesStore({
      listTrendingRecipes: useCase as unknown as ListTrendingRecipesUseCase,
    });

    expect(store.getState().state).toEqual({ status: 'idle' });
  });

  it('transitions through loading to loaded with the recipes on success', async () => {
    const recipes = [makeRecipe({ id: 'r1' }), makeRecipe({ id: 'r2' })];
    let resolve: (r: Result<RecipeSummaryEntity[], Failure>) => void = () => {};
    const pending = new Promise<Result<RecipeSummaryEntity[], Failure>>((r) => {
      resolve = r;
    });
    const useCase = { execute: jest.fn().mockReturnValue(pending) };
    const store = configureTrendingRecipesStore({
      listTrendingRecipes: useCase as unknown as ListTrendingRecipesUseCase,
    });

    const inFlight = store.getState().load();
    expect(store.getState().state).toEqual({ status: 'loading' });

    resolve(ok(recipes));
    await inFlight;

    expect(store.getState().state).toEqual({ status: 'loaded', recipes });
  });

  it('transitions to error with the failure on repository failure', async () => {
    const failure = new NetworkFailure('offline');
    const useCase = makeUseCase(fail(failure));
    const store = configureTrendingRecipesStore({
      listTrendingRecipes: useCase as unknown as ListTrendingRecipesUseCase,
    });

    await store.getState().load();

    expect(store.getState().state).toEqual({ status: 'error', failure });
  });

  it('forwards the limit argument to the use case', async () => {
    const useCase = makeUseCase(ok([]));
    const store = configureTrendingRecipesStore({
      listTrendingRecipes: useCase as unknown as ListTrendingRecipesUseCase,
    });

    await store.getState().load(6);

    expect(useCase.execute).toHaveBeenCalledWith(6);
  });

  it('drops an answer in the old language that lands after the new one', async () => {
    const answers: ((r: Result<RecipeSummaryEntity[], Failure>) => void)[] = [];
    const listTrendingRecipes = { execute: () => new Promise((resolve) => answers.push(resolve)) } as unknown as ListTrendingRecipesUseCase;
    const store = configureTrendingRecipesStore({ listTrendingRecipes });
    const first = store.getState().load();
    const second = store.getState().load();
    answers[1]!(ok([makeRecipe({ name: 'حساء' })]));
    await second;
    answers[0]!(ok([makeRecipe({ name: 'Soup' })]));
    await first;
    const { state } = store.getState();
    expect(state.status === 'loaded' && state.recipes.map((recipe) => recipe.name)).toEqual(['حساء']);
  });

  it('reads again in place for a new language, keeping what it shows when that fails', async () => {
    const execute = jest.fn().mockResolvedValue(ok([makeRecipe({ name: 'Soup' })]));
    const store = configureTrendingRecipesStore({ listTrendingRecipes: { execute } as unknown as ListTrendingRecipesUseCase });
    await store.getState().reread();
    expect(execute).not.toHaveBeenCalled();
    await store.getState().load();
    const shown = () => {
      const { state } = store.getState();
      return state.status === 'loaded' ? state.recipes.map((recipe) => recipe.name) : state.status;
    };

    execute.mockResolvedValueOnce(fail(new NetworkFailure('offline')));
    const failing = store.getState().reread();
    expect(shown()).toEqual(['Soup']);
    await failing;
    expect(shown()).toEqual(['Soup']);

    execute.mockResolvedValueOnce(ok([makeRecipe({ name: 'Suppe' })]));
    await store.getState().reread();
    expect(shown()).toEqual(['Suppe']);
  });

  it('starts over when the first load had failed', async () => {
    const execute = jest.fn().mockResolvedValueOnce(fail(new NetworkFailure('offline'))).mockResolvedValue(ok([makeRecipe()]));
    const store = configureTrendingRecipesStore({ listTrendingRecipes: { execute } as unknown as ListTrendingRecipesUseCase });
    await store.getState().load();
    await store.getState().reread();
    expect(store.getState().state.status).toBe('loaded');
  });
});
