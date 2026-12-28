import type { StoreApi } from 'zustand/vanilla';
import { configureRecipeAuthoringStore } from '@application/recipes/create/recipe-authoring-store';
import type {
  CreateRecipeUseCase,
} from '@application/recipes/create/create-recipe-use-case';
import type { GenerateRecipeUseCase } from '@application/recipes/generate/generate-recipe-use-case';
import type { GenerateRecipeInput } from '@application/recipes/generate/generate-recipe-input';
import type { RefineRecipeUseCase } from '@application/recipes/refine/refine-recipe-use-case';
import type { MyRecipesStore } from '@application/recipes/my-recipes/my-recipes-store-contract';
import type { DeleteRecipeUseCase } from '@application/recipes/delete/delete-recipe-use-case';
import { UnknownFailure, type Failure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { Result } from '@core/result/result';
import { DietProfile } from '@domain/diet/diet-profile';
import { RecipeEntity } from '@domain/recipes/recipe-entity';
import { CuisineKey } from '@domain/recipes/taxonomy/cuisine-key';
import { RecipeCategory } from '@domain/recipes/taxonomy/recipe-category';
import { Difficulty } from '@domain/recipes/difficulty';
import type { RecipeDetailStore } from '@application/recipes/detail/recipe-detail-store-contract';
import type { RecipeListStore } from '@application/recipes/list/recipe-list-store-contract';
import { RecipeOrigin } from '@domain/recipes/provenance/recipe-origin';



const makeRecipe = (overrides: Partial<Parameters<typeof RecipeEntity.create>[0]> = {}): RecipeEntity => {
  const result = RecipeEntity.create({
    origin: RecipeOrigin.User,
    id: 'r1',
    name: 'AI Recipe',
    cuisine: CuisineKey.Italian,
    category: RecipeCategory.Dinner,
    difficulty: Difficulty.Easy,
    ingredients: ['flour'],
    instructions: ['mix'],
    prepTimeMinutes: 10,
    cookTimeMinutes: 20,
    servings: 2,
    caloriesPerServing: 0,
    image: 'https://cdn.example.com/r1.webp',
    media: [{ type: 'image', url: 'https://cdn.example.com/r1.webp' }],
    rating: 4.5,
    tags: [],
    mealType: [],
    tips: [],
    ownerId: 'owner-1',
    likeCount: 0,
    viewCount: 0,
    moderationStatus: 'approved',
    isPublished: true,
    commentCount: 0,
    ...overrides,
      sourcePlatform: null,
    aiWritten: false,
  });
  if (!result.ok) throw new Error('failed to build Recipe fixture');
  return result.value;
};

// Hand-rolled fakes — we only exercise generateRecipe in this file, but the
// store requires all five use cases at construction time.
const fakeCreateUseCase = {
  execute: () => Promise.resolve(fail(new UnknownFailure('not used'))),
} as unknown as CreateRecipeUseCase;

// The Created list: a preview must never be added to it.
const mineAdded = jest.fn();
const fakeMine = { getState: () => ({ addLocal: mineAdded, removeLocal: jest.fn() }) } as unknown as StoreApi<MyRecipesStore>;
beforeEach(() => mineAdded.mockClear());

const fakeDeleteUseCase = {
  execute: () => Promise.resolve(ok(undefined)),
} as unknown as DeleteRecipeUseCase;

const fakeRefineUseCase = {
  execute: () => Promise.resolve(fail(new UnknownFailure('not used'))),
} as unknown as RefineRecipeUseCase;


// Generate flow never touches these — provide no-op stubs that satisfy the
// interface so the store constructs without exercising the sibling caches.
const fakeRecipeListStore = {
  getState: () => ({ replace: () => undefined, remove: () => undefined }),
} as unknown as StoreApi<RecipeListStore>;

const fakeRecipeDetailStore = {
  getState: () => ({ replace: () => undefined, remove: () => undefined }),
} as unknown as StoreApi<RecipeDetailStore>;

interface DeferredGenerateUseCase {
  useCase: GenerateRecipeUseCase;
  resolve: (r: Result<RecipeEntity, Failure>) => void;
  lastInput: GenerateRecipeInput | null;
}

// Returns a use case whose `execute` returns a promise the test controls.
const makeDeferredGenerateUseCase = (): DeferredGenerateUseCase => {
  let resolveFn: (r: Result<RecipeEntity, Failure>) => void = () => undefined;
  const promise = new Promise<Result<RecipeEntity, Failure>>((res) => {
    resolveFn = res;
  });
  const ref: DeferredGenerateUseCase = {
    useCase: {
      execute: (input: GenerateRecipeInput) => {
        ref.lastInput = input;
        return promise;
      },
    } as unknown as GenerateRecipeUseCase,
    resolve: (r) => resolveFn(r),
    lastInput: null,
  };
  return ref;
};

const makeStoreWithGenerateResult = (result: Result<RecipeEntity, Failure>) => {
  const generateUseCase = {
    execute: (_input: GenerateRecipeInput) => Promise.resolve(result),
  } as unknown as GenerateRecipeUseCase;

  return configureRecipeAuthoringStore({
    createRecipeUseCase: fakeCreateUseCase,
    myRecipesStore: fakeMine,
    generateRecipeUseCase: generateUseCase,
    refineRecipeUseCase: fakeRefineUseCase,
    deleteRecipeUseCase: fakeDeleteUseCase,
    recipeListStore: fakeRecipeListStore,
    recipeDetailStore: fakeRecipeDetailStore,
  });
};

describe('recipeAuthoringStore.generateRecipe', () => {
  it('starts with generateState idle', () => {
    const store = makeStoreWithGenerateResult(ok(makeRecipe()));

    expect(store.getState().generateState).toEqual({ status: 'idle' });
    expect(store.getState().localRecipes).toEqual([]);
  });

  it('transitions to generating synchronously before the promise resolves', async () => {
    const deferred = makeDeferredGenerateUseCase();
    const store = configureRecipeAuthoringStore({
      createRecipeUseCase: fakeCreateUseCase,
      myRecipesStore: fakeMine,
      generateRecipeUseCase: deferred.useCase,
      refineRecipeUseCase: fakeRefineUseCase,
      deleteRecipeUseCase: fakeDeleteUseCase,
      recipeListStore: fakeRecipeListStore,
      recipeDetailStore: fakeRecipeDetailStore,
    });

    const pending = store.getState().generateRecipe('pasta');

    // Synchronous check — state must have flipped before we await.
    expect(store.getState().generateState).toEqual({ status: 'generating' });

    deferred.resolve(ok(makeRecipe()));
    await pending;
  });

  it('on success, sets generateState.success, but does NOT touch recipes', async () => {
    const recipe = makeRecipe({ id: 'r-new', name: 'New AI Dish' });
    const store = makeStoreWithGenerateResult(ok(recipe));

    await store.getState().generateRecipe('pasta');

    const s = store.getState();
    expect(s.generateState.status).toBe('success');
    if (s.generateState.status === 'success') {
      expect(s.generateState.recipe).toBe(recipe);
    }
    // WHY: `/recipes/generate` does not persist the recipe — it returns a
    // preview with a throwaway id. Prepending it to `recipes` would show a
    // phantom entry in "My Recipes" that does not exist on the server.
    expect(s.localRecipes).toEqual([]);
  });

  it('leaves existing recipes untouched when a recipe is generated', async () => {
    const existing = makeRecipe({ id: 'existing' });
    const generated = makeRecipe({ id: 'generated' });
    const store = makeStoreWithGenerateResult(ok(generated));
    store.getState().add(existing);

    await store.getState().generateRecipe('pasta');

    const s = store.getState();
    expect(s.localRecipes.map((r) => r.id)).toEqual(['existing']);
  });

  it("hands the cook's diet on with the prompt", async () => {
    const execute = jest.fn(async () => ok(makeRecipe()));
    const store = configureRecipeAuthoringStore({
      createRecipeUseCase: fakeCreateUseCase,
      myRecipesStore: fakeMine,
      generateRecipeUseCase: { execute } as unknown as GenerateRecipeUseCase,
      refineRecipeUseCase: fakeRefineUseCase,
      deleteRecipeUseCase: fakeDeleteUseCase,
      recipeListStore: fakeRecipeListStore,
      recipeDetailStore: fakeRecipeDetailStore,
    });
    const diet = DietProfile.empty.withAvoided('milk', true);

    await store.getState().generateRecipe('pasta', diet);

    expect(execute).toHaveBeenCalledWith({ prompt: 'pasta', diet });
  });

  it('on failure, sets generateState.error and leaves recipes untouched', async () => {
    const failure = new UnknownFailure('AI down');
    const store = makeStoreWithGenerateResult(fail(failure));

    await store.getState().generateRecipe('pasta');

    const s = store.getState();
    expect(s.generateState.status).toBe('error');
    if (s.generateState.status === 'error') {
      expect(s.generateState.failure).toBe(failure);
    }
    expect(s.localRecipes).toEqual([]);
  });

  it('resetGenerateState returns generateState to idle', async () => {
    const store = makeStoreWithGenerateResult(ok(makeRecipe()));

    await store.getState().generateRecipe('pasta');
    expect(store.getState().generateState.status).toBe('success');

    store.getState().resetGenerateState();

    expect(store.getState().generateState).toEqual({ status: 'idle' });
  });
});
