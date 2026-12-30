import type { Failure } from '@shared-kernel/core';
import type { CollectionEntity } from '@domain/collections/collection-entity';
import type { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import type { PagedList } from '@application/store/paging/paged-list';

export interface CollectionPageStore {
  collectionId: string | null;
  /** The header: `null` until it is read. */
  collection: CollectionEntity | null;
  /** Why the header could not be read (a deleted or someone else's collection). */
  failure: Failure | null;
  recipes: PagedList<RecipeSummaryEntity>;
  /** Opens a collection, or refreshes it (rows kept) when it is the one already open. */
  open: (collectionId: string) => Promise<void>;
  loadMore: () => Promise<void>;
  /** The recipe was unsaved, so it left every collection. */
  dropRecipe: (recipeId: string) => void;
  /** A rename or delete made elsewhere (`null` = deleted). */
  applyChange: (collectionId: string, renamed: CollectionEntity | null) => void;
  clear: () => void;
}
