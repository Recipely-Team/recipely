/** `GET`/`PUT /me/chef` response: the look's ids per slot and whether premium is live. */
export interface ChefWardrobeDto {
  readonly look: { readonly aura: string; readonly hat: string; readonly top: string; readonly apron: string; readonly accessory: string };
  readonly isPremium: boolean;
}
