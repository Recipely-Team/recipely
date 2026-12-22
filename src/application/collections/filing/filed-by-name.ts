import type { CollectionEntity } from '@domain/collections/collection-entity';

/** Where "save it to Desserts" put the recipe, and whether the collection had to be made for it. */
export interface FiledByName {
  readonly collection: CollectionEntity;
  readonly wasCreated: boolean;
}
