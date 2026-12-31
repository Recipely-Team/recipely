import { StoreStatus } from '@application/store/store-status';
import { RecipeOrigin } from '@domain/recipes/provenance/recipe-origin';
import type { CreateRecipeUseCase } from "@application/recipes/create/create-recipe-use-case";
import type { DeleteRecipeUseCase } from "@application/recipes/delete/delete-recipe-use-case";
import type { RecipeDetailStore } from "@application/recipes/detail/recipe-detail-store-contract";
import type { GenerateRecipeUseCase } from "@application/recipes/generate/generate-recipe-use-case";
import type { RecipeListStore } from "@application/recipes/list/recipe-list-store-contract";
import { configureRecipeAuthoringStore } from "@application/recipes/create/recipe-authoring-store";
import type { MyRecipesStore } from "@application/recipes/my-recipes/my-recipes-store-contract";
import type { RefineRecipeUseCase } from "@application/recipes/refine/refine-recipe-use-case";
import type { StoreApi } from 'zustand/vanilla';
import { fail, ok } from '@shared-kernel/core';
import { UnknownFailure } from '@core/failure';
import type { CreateRecipeInput } from "@domain/recipes/create/create-recipe-input";
import { Difficulty } from "@domain/recipes/difficulty";
import { RecipeEntity } from "@domain/recipes/recipe-entity";
import { RecipeSummaryEntity } from "@domain/recipes/recipe-summary-entity";
import { CuisineKey } from "@domain/recipes/taxonomy/cuisine-key";
import { RecipeCategory } from "@domain/recipes/taxonomy/recipe-category";

const makeRecipe = (
  overrides: Partial<Parameters<typeof RecipeEntity.create>[0]> = {},
): RecipeEntity => {
  const result = RecipeEntity.create({
    origin: RecipeOrigin.User,
    id: "r1",
    name: "My Recipe",
    cuisine: CuisineKey.Italian,
    category: RecipeCategory.Dinner,
    difficulty: Difficulty.Easy,
    ingredients: ["flour"],
    instructions: ["mix"],
    prepTimeMinutes: 10,
    cookTimeMinutes: 20,
    servings: 2,
    caloriesPerServing: 0,
    image: "https://cdn.example.com/r1.webp",
    media: [{ type: "image", url: "https://cdn.example.com/r1.webp" }],
    rating: 4.5,
    tags: [],
    mealType: [],
    tips: [],
    ownerId: "owner-1",
    likeCount: 0,
    viewCount: 0,
    moderationStatus: "approved",
    isPublished: true,
    commentCount: 0,
    ...overrides,
      sourcePlatform: null,
    aiWritten: false,
  });
  if (!result.ok) throw new Error("failed to build Recipe fixture");
  return result.value;
};

const createInput: CreateRecipeInput = {
  name: { en: "New Recipe" },
  cuisine: CuisineKey.Italian,
  category: RecipeCategory.Dinner,
  difficulty: Difficulty.Easy,
  ingredients: { en: ["flour"] },
  instructions: { en: ["mix"] },
  prepTimeMinutes: 5,
  cookTimeMinutes: 10,
  servings: 2,
  media: [],
};

// Hand-rolled fakes — construction requires all use cases, but each test only
// exercises the one(s) relevant to its scenario.
const fakeGenerateUseCase = {
  execute: () => Promise.resolve(fail(new UnknownFailure("not used"))),
} as unknown as GenerateRecipeUseCase;


const fakeRefineUseCase = {
  execute: () => Promise.resolve(fail(new UnknownFailure("not used"))),
} as unknown as RefineRecipeUseCase;

type Deps = Parameters<typeof configureRecipeAuthoringStore>[0];

const makeStore = (overrides: Partial<Deps> = {}) => {
  const recipeListStoreRemove = jest.fn();
  const recipeDetailStoreRemove = jest.fn();
  const mineAdded = jest.fn();
  const mineRemoved = jest.fn();
  const store = configureRecipeAuthoringStore({
    createRecipeUseCase: { execute: () => Promise.resolve(fail(new UnknownFailure("not used"))) } as unknown as CreateRecipeUseCase,
    generateRecipeUseCase: fakeGenerateUseCase,
    refineRecipeUseCase: fakeRefineUseCase,
    deleteRecipeUseCase: { execute: () => Promise.resolve(ok(undefined)) } as unknown as DeleteRecipeUseCase,
    recipeListStore: { getState: () => ({ remove: recipeListStoreRemove }) } as unknown as StoreApi<RecipeListStore>,
    recipeDetailStore: { getState: () => ({ remove: recipeDetailStoreRemove, put: jest.fn() }) } as unknown as StoreApi<RecipeDetailStore>,
    myRecipesStore: { getState: () => ({ addLocal: mineAdded, removeLocal: mineRemoved }) } as unknown as StoreApi<MyRecipesStore>,
    ...overrides,
  });
  return { store, recipeListStoreRemove, recipeDetailStoreRemove, mineAdded, mineRemoved };
};

describe("recipeAuthoringStore CRUD", () => {
  it("a created recipe lands in the Created list", async () => {
    const createRecipeUseCase = { execute: () => Promise.resolve(ok(makeRecipe({ id: "r-created", name: "Added Recipe" }))) } as unknown as CreateRecipeUseCase;
    const { store, mineAdded } = makeStore({ createRecipeUseCase });

    await store.getState().createRecipe(createInput);

    expect(store.getState().createState.status).toBe("success");
    expect(mineAdded).toHaveBeenCalledTimes(1);
    expect((mineAdded.mock.calls[0][0] as RecipeSummaryEntity).name).toBe("Added Recipe");
  });

  // Its text is in the old language; kept here, it would hide the server's translation for the whole session.
  it("a recipe finished after a language switch or a sign-out is not kept on the device", async () => {
    let finish: () => void = () => undefined;
    const createRecipeUseCase = {
      execute: () => new Promise((resolve) => (finish = () => resolve(ok(makeRecipe({ id: "r-late" }))))),
    } as unknown as CreateRecipeUseCase;
    const { store, mineAdded } = makeStore({ createRecipeUseCase });
    const creating = store.getState().createRecipe(createInput);
    store.getState().clear();
    finish();
    await creating;

    expect(store.getState().createState.status).toBe("success");
    expect(mineAdded).not.toHaveBeenCalled();
  });

  it("a failed create changes no list", async () => {
    const failure = new UnknownFailure("boom");
    const createRecipeUseCase = { execute: () => Promise.resolve(fail(failure)) } as unknown as CreateRecipeUseCase;
    const { store, mineAdded } = makeStore({ createRecipeUseCase });

    await store.getState().createRecipe(createInput);

    expect(store.getState().createState).toEqual({ status: "error", failure });
    expect(mineAdded).not.toHaveBeenCalled();
  });

  it("a deleted recipe leaves the Created list, the feed and the detail cache", async () => {
    const { store, recipeListStoreRemove, recipeDetailStoreRemove, mineRemoved } = makeStore();
    await store.getState().deleteRecipe("r-to-delete");

    expect(store.getState().deleteState).toEqual({ status: "success" });
    expect(mineRemoved).toHaveBeenCalledWith("r-to-delete");
    expect(recipeListStoreRemove).toHaveBeenCalledWith("r-to-delete");
    expect(recipeDetailStoreRemove).toHaveBeenCalledWith("r-to-delete");
  });

  it("a failed delete touches nothing else", async () => {
    const failure = new UnknownFailure("cannot delete");
    const deleteRecipeUseCase = { execute: () => Promise.resolve(fail(failure)) } as unknown as DeleteRecipeUseCase;
    const { store, recipeListStoreRemove, mineRemoved } = makeStore({ deleteRecipeUseCase });
    await store.getState().deleteRecipe("r-stays");

    expect(store.getState().deleteState).toEqual({ status: "error", failure });
    expect(mineRemoved).not.toHaveBeenCalled();
    expect(recipeListStoreRemove).not.toHaveBeenCalled();
  });
});

describe("recipeAuthoringStore resets", () => {
  it("returns the delete state to idle after a failed delete, so the next try starts clean", async () => {
    const { store } = makeStore({ deleteRecipeUseCase: { execute: () => Promise.resolve(fail(new UnknownFailure("nope"))) } as unknown as DeleteRecipeUseCase });
    await store.getState().deleteRecipe("r1");

    store.getState().resetDeleteState();

    expect(store.getState().deleteState.status).toBe(StoreStatus.Idle);
  });
});
