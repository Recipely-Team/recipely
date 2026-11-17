import { chefCatalogue } from '@domain/chef/chef-catalogue';
import type { ChefLook } from '@domain/chef/chef-look';
import { defaultChefLook } from '@domain/chef/default-chef-look';
import { ChefSlot } from '@domain/chef/chef-slot';

/**
 * A look from untrusted ids (the wire, the assistant): every id the catalogue
 * knows is kept, anything else falls back to the default for that slot — an
 * older app meeting a newer item draws the default rather than nothing.
 */
export const toChefLook = (ids: Readonly<Partial<Record<string, string>>>): ChefLook => {
  const pick = <K extends keyof ChefLook>(slot: K): ChefLook[K] => {
    const wanted = ids[slot];
    const item = chefCatalogue[slot].find((entry) => entry.id === wanted);
    return (item?.id ?? defaultChefLook[slot]) as ChefLook[K];
  };
  return {
    [ChefSlot.Aura]: pick('aura'),
    [ChefSlot.Hat]: pick('hat'),
    [ChefSlot.Top]: pick('top'),
    [ChefSlot.Apron]: pick('apron'),
    [ChefSlot.Accessory]: pick('accessory'),
  };
};
