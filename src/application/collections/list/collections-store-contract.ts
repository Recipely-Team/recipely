import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import type { CollectionEntity } from '@domain/collections/collection-entity';
import type { PagedList } from '@application/store/paging/paged-list';

export interface CollectionsStore {
  collections: PagedList<CollectionEntity>;
  /** The first page, or a refresh that keeps the rows once loaded. */
  load: () => Promise<void>;
  loadMore: () => Promise<void>;
  /** Re-reads counts and covers after a recipe moved, only when someone has the list open. */
  refreshIfLoaded: () => void;
  create: (rawName: string) => Promise<Result<CollectionEntity, Failure>>;
  rename: (collectionId: string, rawName: string) => Promise<Result<CollectionEntity, Failure>>;
  remove: (collectionId: string) => Promise<Failure | null>;
  clear: () => void;
}
