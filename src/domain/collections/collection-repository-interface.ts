import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import type { Page } from '@domain/common/page';
import type { CollectionChoice } from '@domain/collections/collection-choice';
import type { CollectionEntity } from '@domain/collections/collection-entity';
import type { CollectionName } from '@domain/collections/collection-name';
import type { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';

/** The signed-in user's collections (`/me/collections`). */
export interface CollectionRepositoryInterface {
  list(page: number, pageSize: number): Promise<Result<Page<CollectionEntity>, Failure>>;
  listChoices(recipeId: string, page: number, pageSize: number): Promise<Result<Page<CollectionChoice>, Failure>>;
  get(collectionId: string): Promise<Result<CollectionEntity, Failure>>;
  create(name: CollectionName): Promise<Result<CollectionEntity, Failure>>;
  rename(collectionId: string, name: CollectionName): Promise<Result<CollectionEntity, Failure>>;
  delete(collectionId: string): Promise<Result<void, Failure>>;
  /** Files the recipe, saving it as well. */
  addRecipe(collectionId: string, recipeId: string): Promise<Result<void, Failure>>;
  /** Takes the recipe out; it stays saved. */
  removeRecipe(collectionId: string, recipeId: string): Promise<Result<void, Failure>>;
  listRecipes(collectionId: string, page: number, pageSize: number, search?: string): Promise<Result<Page<RecipeSummaryEntity>, Failure>>;
}
