import type { Result } from '@core/result/result';
import type { Failure } from '@core/failure';
import type { ChefLook } from '@domain/chef/chef-look';
import type { ChefWardrobeState } from '@domain/chef/chef-wardrobe-state';

/**
 * Where the signed-in user's chef is kept (the backend's `/me/chef`).
 *
 * @remarks
 * - **`load`** answers the look to draw — premium items already replaced when
 *   premium has lapsed. **`save`** is refused for a premium item without premium.
 */
export interface ChefLookRepositoryInterface {
  load(): Promise<Result<ChefWardrobeState, Failure>>;
  save(look: ChefLook): Promise<Result<ChefWardrobeState, Failure>>;
}
