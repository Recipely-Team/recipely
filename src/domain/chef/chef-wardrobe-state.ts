import type { ChefLook } from '@domain/chef/chef-look';

/** What the backend says about the user's chef: the look to draw, and whether premium items are open. */
export interface ChefWardrobeState {
  readonly look: ChefLook;
  readonly isPremium: boolean;
}
