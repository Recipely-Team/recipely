import type { Result } from '@core/result/result';
import type { Failure } from '@core/failure';
import type { ChefLook } from '@domain/chef/chef-look';
import type { ChefWardrobeState } from '@domain/chef/chef-wardrobe-state';

/** The signed-in user's chef, read by every assistant surface and the wardrobe. */
export interface ChefStore {
  /** The look to draw; the default until the backend answers, and for guests. */
  look: ChefLook;
  /** Whether premium items are open, as the backend last said. */
  isPremium: boolean;
  /** True once the backend has answered this session. */
  hasLoaded: boolean;
  /** Asks the backend for the saved look; concurrent calls share one request. */
  refresh: () => Promise<void>;
  /** Shows `look` at once and saves it; on failure the previous look comes back. */
  save: (look: ChefLook) => Promise<Result<ChefWardrobeState, Failure>>;
  /** Back to the default chef (sign-out, account switch). */
  clear: () => void;
}
