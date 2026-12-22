import { NotFoundFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { CollectionEntity } from '@domain/collections/collection-entity';
import type { CollectionRepositoryInterface } from '@domain/collections/collection-repository-interface';
import type { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import { collectionOf } from '@domain/collections/__fixtures__/collection-of';

type Port = CollectionRepositoryInterface;

const pageOf = <T>(all: readonly T[], page: number, pageSize: number) => ({
  items: all.slice((page - 1) * pageSize, page * pageSize),
  total: all.length,
  page,
  pageSize,
  hasMore: page * pageSize < all.length,
});

/**
 * A backend holding `collections`, where `filedIn` are the ids already holding the asked recipe and
 * `recipes` fill every collection page. Every method is a `jest.fn` a test can re-answer.
 */
export const fakeCollectionRepository = (
  collections: readonly CollectionEntity[] = [],
  filedIn: readonly string[] = [],
  recipes: readonly RecipeSummaryEntity[] = [],
): jest.Mocked<CollectionRepositoryInterface> => ({
  list: jest.fn<ReturnType<Port['list']>, Parameters<Port['list']>>(async (page, pageSize) => ok(pageOf(collections, page, pageSize))),
  listChoices: jest.fn<ReturnType<Port['listChoices']>, Parameters<Port['listChoices']>>(async (_recipeId, page, pageSize) =>
    ok(pageOf(collections.map((collection) => ({ collection, holdsRecipe: filedIn.includes(collection.id) })), page, pageSize)),
  ),
  get: jest.fn<ReturnType<Port['get']>, Parameters<Port['get']>>(async (collectionId) => {
    const found = collections.find((collection) => collection.id === collectionId);
    return found === undefined ? fail(new NotFoundFailure('no such collection')) : ok(found);
  }),
  create: jest.fn<ReturnType<Port['create']>, Parameters<Port['create']>>(async (name) => ok(collectionOf({ id: 'c-new', name: name.value }))),
  rename: jest.fn<ReturnType<Port['rename']>, Parameters<Port['rename']>>(async (collectionId, name) => {
    const found = collections.find((collection) => collection.id === collectionId);
    return ok(collectionOf({ id: collectionId, name: name.value, recipeCount: found?.recipeCount ?? 0 }));
  }),
  delete: jest.fn<ReturnType<Port['delete']>, Parameters<Port['delete']>>(async () => ok(undefined)),
  addRecipe: jest.fn<ReturnType<Port['addRecipe']>, Parameters<Port['addRecipe']>>(async () => ok(undefined)),
  removeRecipe: jest.fn<ReturnType<Port['removeRecipe']>, Parameters<Port['removeRecipe']>>(async () => ok(undefined)),
  listRecipes: jest.fn<ReturnType<Port['listRecipes']>, Parameters<Port['listRecipes']>>(async (_collectionId, page, pageSize) =>
    ok(pageOf(recipes, page, pageSize)),
  ),
});
