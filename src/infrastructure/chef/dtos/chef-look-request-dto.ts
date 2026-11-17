/** `PUT /me/chef` body: one catalogue id per slot. */
export interface ChefLookRequestDto {
  readonly aura: string;
  readonly hat: string;
  readonly top: string;
  readonly apron: string;
  readonly accessory: string;
}
