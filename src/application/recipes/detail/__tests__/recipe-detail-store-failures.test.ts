import { configureRecipeDetailStore } from '@application/recipes/detail/recipe-detail-store';
import { StoreStatus } from '@application/store/store-status';
import { fail, ok } from '@core/result/result-helpers';
import type { Result } from '@core/result/result';
import { NetworkFailure, type Failure } from '@core/failure';
import type { RecipeDetail } from '@domain/recipes/recipe-detail';
import type { RecipeRepositoryInterface } from '@domain/recipes/recipe-repository-interface';
import { GetRecipeUseCase } from '@application/recipes/detail/get-recipe-use-case';
import type { AddRecipePhotoUseCase } from '@application/recipes/photos/add-recipe-photo-use-case';
import type { RemoveRecipeMediaUseCase } from '@application/recipes/photos/remove-recipe-media-use-case';
import { recipeEntityOf } from '@application/__fixtures__/recipe-entity-of';

type Answer = Result<RecipeDetail, Failure>;

const storeAnswering = (...answers: Answer[]) => {
  const queue = [...answers];
  return configureRecipeDetailStore({
    getRecipe: new GetRecipeUseCase({
      getRecipe: () => Promise.resolve(queue.shift() ?? fail(new NetworkFailure('no answer'))),
    } as Partial<RecipeRepositoryInterface> as RecipeRepositoryInterface),
    addRecipePhoto: {} as AddRecipePhotoUseCase,
    removeRecipeMedia: {} as RemoveRecipeMediaUseCase,
  });
};
const detail = (name: string, likedByMe = false): Answer => ok({ recipe: recipeEntityOf({ id: 'r1', name }), likedByMe });

describe('recipeDetailStore: reading a recipe', () => {
  it('shows the error when a recipe that was never loaded cannot be read', async () => {
    const store = storeAnswering(fail(new NetworkFailure('offline')));

    await store.getState().load('r1');

    const entry = store.getState().byId['r1'];
    expect(entry?.status).toBe(StoreStatus.Error);
  });

  it('keeps the recipe on screen when a refresh fails', async () => {
    const store = storeAnswering(detail('Soup'), fail(new NetworkFailure('offline')));
    await store.getState().load('r1');

    await store.getState().load('r1');

    const entry = store.getState().byId['r1'];
    expect(entry?.status === StoreStatus.Loaded && entry.recipe.name).toBe('Soup');
  });

  it('shows the fresh recipe after a refresh succeeds', async () => {
    const store = storeAnswering(detail('Soup'), detail('Çorba', true));
    await store.getState().load('r1');

    await store.getState().load('r1');

    const entry = store.getState().byId['r1'];
    expect(entry?.status === StoreStatus.Loaded && [entry.recipe.name, entry.likedByMe]).toEqual(['Çorba', true]);
  });
});

describe('recipeDetailStore: removing and putting', () => {
  it('forgets a recipe that was removed', async () => {
    const store = storeAnswering(detail('Soup'));
    await store.getState().load('r1');

    store.getState().remove('r1');

    expect(store.getState().byId).toEqual({});
  });

  it('ignores the removal of a recipe it never held', async () => {
    const store = storeAnswering(detail('Soup'));
    await store.getState().load('r1');
    const before = store.getState().byId;

    store.getState().remove('other');

    expect(store.getState().byId).toBe(before);
  });

  it('drops an answer that lands after its recipe was removed', async () => {
    let resolve: (a: Answer) => void = () => undefined;
    const store = configureRecipeDetailStore({
      getRecipe: new GetRecipeUseCase({
        getRecipe: () => new Promise<Answer>((r) => { resolve = r; }),
      } as Partial<RecipeRepositoryInterface> as RecipeRepositoryInterface),
      addRecipePhoto: {} as AddRecipePhotoUseCase,
      removeRecipeMedia: {} as RemoveRecipeMediaUseCase,
    });

    const loading = store.getState().load('r1');
    store.getState().remove('r1');
    resolve(detail('Soup'));
    await loading;

    expect(store.getState().byId['r1']).toBeUndefined();
  });

  it('puts a recipe nobody loaded as not liked and never fetched', () => {
    const store = storeAnswering();

    store.getState().put(recipeEntityOf({ id: 'r1', name: 'Soup' }));

    const entry = store.getState().byId['r1'];
    expect(entry?.status === StoreStatus.Loaded && [entry.likedByMe, entry.fetchedAt]).toEqual([false, 0]);
  });

  it('keeps the cached like and its age when a recipe is put over it', async () => {
    const store = storeAnswering(detail('Soup', true));
    await store.getState().load('r1');
    const before = store.getState().byId['r1'];
    const age = before?.status === StoreStatus.Loaded ? before.fetchedAt : -1;

    store.getState().put(recipeEntityOf({ id: 'r1', name: 'Soup 2' }));

    const entry = store.getState().byId['r1'];
    expect(entry?.status === StoreStatus.Loaded && [entry.likedByMe, entry.fetchedAt, entry.recipe.name]).toEqual([true, age, 'Soup 2']);
  });
});
