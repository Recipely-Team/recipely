import type { chefCatalogue } from '@domain/chef/chef-catalogue';

type ItemOf<K extends keyof typeof chefCatalogue> = (typeof chefCatalogue)[K][number]['id'];

/**
 * What one user's chef wears: one catalogue id per slot.
 *
 * @remarks
 * - **This is the whole character state.** The app, the backend and every game
 *   draw the chef from this value and nothing else.
 */
export interface ChefLook {
  readonly aura: ItemOf<'aura'>;
  readonly hat: ItemOf<'hat'>;
  readonly top: ItemOf<'top'>;
  readonly apron: ItemOf<'apron'>;
  readonly accessory: ItemOf<'accessory'>;
}
