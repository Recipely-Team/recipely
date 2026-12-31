import { configureRecipeDetailStore } from '@application/recipes/detail/recipe-detail-store';
import { StoreStatus } from '@application/store/store-status';
import { type Failure, ok, type Result } from '@shared-kernel/core';
import type { RecipeDetail } from '@domain/recipes/recipe-detail';
import type { RecipeRepositoryInterface } from '@domain/recipes/recipe-repository-interface';
import type { AddRecipePhotoUseCase } from '@application/recipes/photos/add-recipe-photo-use-case';
import { GetRecipeUseCase } from '@application/recipes/detail/get-recipe-use-case';
import type { RemoveRecipeMediaUseCase } from '@application/recipes/photos/remove-recipe-media-use-case';
import { recipeEntityOf } from '@application/__fixtures__/recipe-entity-of';

const RECIPE_ID = 'recipe-1';

type Answer = Result<RecipeDetail, Failure>;

/** A store whose recipe fetches the test answers by hand, in any order. */
const deferredStore = () => {
  const pending: ((answer: Answer) => void)[] = [];
  const store = configureRecipeDetailStore({
    getRecipe: new GetRecipeUseCase({
      getRecipe: () => new Promise<Answer>((resolve) => pending.push(resolve)),
    } as Partial<RecipeRepositoryInterface> as RecipeRepositoryInterface),
    addRecipePhoto: {} as AddRecipePhotoUseCase,
    removeRecipeMedia: {} as RemoveRecipeMediaUseCase,
  });
  return { store, pending };
};

const liked = (likedByMe: boolean, name = 'Soup'): Answer => ok({ recipe: recipeEntityOf({ id: RECIPE_ID, name }), likedByMe });

/**
 * Review finding: `load` had no session guard, so a recipe answer landing after
 * sign-out wrote the previous account's like back into the cleared store, and an
 * older answer could overwrite a newer one.
 */
describe('recipeDetailStore — answers that outlive their request', () => {
  it('a recipe answer that lands after sign-out does not bring back the previous account\'s like', async () => {
    const { store, pending } = deferredStore();
    const loading = store.getState().load(RECIPE_ID);
    store.getState().clear();
    pending[0]!(liked(true));
    await loading;

    expect(store.getState().byId).toEqual({});
  });

  it('an older answer landing after a newer one does not overwrite it', async () => {
    const { store, pending } = deferredStore();
    const first = store.getState().load(RECIPE_ID);
    const second = store.getState().load(RECIPE_ID);
    pending[1]!(liked(false, 'New'));
    await second;
    pending[0]!(liked(true, 'Old'));
    await first;

    const state = store.getState().byId[RECIPE_ID];
    expect(state?.status === StoreStatus.Loaded && [state.recipe.name, state.likedByMe]).toEqual(['New', false]);
  });

  it('a read that started before a publish does not bring "Only you can see this recipe" back', async () => {
    const { store, pending } = deferredStore();
    const loading = store.getState().load(RECIPE_ID);
    const mine = recipeEntityOf({ id: RECIPE_ID }).withPublishOutcome({ isPublished: false, moderationStatus: 'draft' });
    store.getState().put(mine.withPublishOutcome({ isPublished: true, moderationStatus: 'approved' }));
    pending[0]!(ok({ recipe: mine, likedByMe: false }));
    await loading;

    const state = store.getState().byId[RECIPE_ID];
    expect(state?.status === StoreStatus.Loaded && state.recipe.ownerStatus).toBe('published');
  });

  // Changing the language left an open recipe, and cook mode, in the old one (2026-12-30).
  it('reads every cached recipe again, the last opened first, and keeps each on screen meanwhile', async () => {
    const asked: string[] = [];
    let language = 'en';
    const store = configureRecipeDetailStore({
      getRecipe: new GetRecipeUseCase({
        getRecipe: async (id: string, isView?: boolean) => {
          asked.push(`${id}:${language}${isView === false ? ':unseen' : ''}`);
          return ok({ recipe: recipeEntityOf({ id, name: `${id} ${language}` }), likedByMe: false });
        },
      } as Partial<RecipeRepositoryInterface> as RecipeRepositoryInterface),
      addRecipePhoto: {} as AddRecipePhotoUseCase,
      removeRecipeMedia: {} as RemoveRecipeMediaUseCase,
    });
    for (const id of ['old', 'new']) await store.getState().load(id);
    asked.length = 0;
    language = 'ar';

    const rereading = store.getState().reread();
    expect(store.getState().byId['new']?.status).toBe(StoreStatus.Loaded);
    await rereading;

    // Not a view: nobody opened anything, and the author's count would grow with every switch.
    expect(asked).toEqual(['new:ar:unseen', 'old:ar:unseen']);
    const shown = store.getState().byId['old'];
    expect(shown?.status === StoreStatus.Loaded && shown.recipe.name).toBe('old ar');

    // Reading again is not opening: the recipe on screen still comes first the next time.
    asked.length = 0;
    await store.getState().reread();
    expect(asked[0]).toBe('new:ar:unseen');
  });

  it('stops reading again when the session ends', async () => {
    const { store, pending } = deferredStore();
    void store.getState().load(RECIPE_ID);
    const rereading = store.getState().reread();
    store.getState().clear();
    pending[1]!(liked(true));
    await rereading;
    expect(store.getState().byId).toEqual({});
  });
});
