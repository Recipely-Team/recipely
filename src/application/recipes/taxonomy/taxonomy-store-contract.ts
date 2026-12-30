import type { Failure } from '@shared-kernel/core';
import type { TaxonomyItem } from '@domain/recipes/taxonomy/taxonomy-item';
import { type StoreStatus } from '@application/store/store-status';

export interface TaxonomyStore {
  cuisines: readonly TaxonomyItem[];
  categories: readonly TaxonomyItem[];
  status: StoreStatus;
  failure: Failure | null;
  /**
   * Loads the cuisine + category catalogs. Idempotent: a no-op while already
   * `loading` or once `ready`, so screens can call it freely on mount without
   * triggering duplicate fetches.
   */
  load: () => Promise<void>;
  /**
   * Fetches the catalogs again: the server names them in the reader's language, and that changed. The newest
   * fetch wins, so one still on its way in the old language is dropped. A no-op before the first `load`.
   */
  reload: () => Promise<void>;
}
