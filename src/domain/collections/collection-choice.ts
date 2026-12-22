import type { CollectionEntity } from '@domain/collections/collection-entity';

/** One row of the Save to sheet: a collection, and whether it already holds the recipe the sheet is for. */
export interface CollectionChoice {
  readonly collection: CollectionEntity;
  readonly holdsRecipe: boolean;
}
