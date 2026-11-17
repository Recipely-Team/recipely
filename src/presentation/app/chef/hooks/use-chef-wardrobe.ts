import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useStore } from 'zustand';
import { chefCatalogue } from '@domain/chef/chef-catalogue';
import type { ChefLook } from '@domain/chef/chef-look';
import { ChefSlot } from '@domain/chef/chef-slot';
import { useStores } from '@presentation/bootstrap/use-stores';
import { RoutePaths } from '@presentation/base/constants';
import { useChefLook } from '@presentation/base/hooks/chef/use-chef-look';
import { useIsPremium } from '@presentation/base/hooks/subscriptions/use-is-premium';

type Slot = keyof ChefLook;

/** What the wardrobe screen shows and does. */
interface ChefWardrobe {
  readonly look: ChefLook;
  readonly slot: Slot;
  readonly items: readonly { readonly id: string; readonly isFree: boolean }[];
  readonly isPremium: boolean;
  readonly hasSaveFailed: boolean;
  readonly selectSlot: (slot: Slot) => void;
  readonly selectItem: (id: string) => void;
}

/**
 * The wardrobe's flow (Board · Chef).
 *
 * @remarks
 * - **A free item is worn at once** and saved; a refused save puts the old
 *   look back (the store does that) and shows a line under the grid.
 * - **A premium item without premium opens the paywall**; with premium it is
 *   worn like any other.
 */
export const useChefWardrobe = (): ChefWardrobe => {
  const router = useRouter();
  const { chefStore } = useStores();
  const look = useChefLook();
  const isPremiumAccount = useIsPremium();
  const hasPremiumItems = useStore(chefStore, (s) => s.isPremium);
  const isPremium = isPremiumAccount || hasPremiumItems;
  const [slot, setSlot] = useState<Slot>(ChefSlot.Aura);
  const [hasSaveFailed, setHasSaveFailed] = useState(false);

  const selectItem = (id: string): void => {
    const item = chefCatalogue[slot].find((entry) => entry.id === id);
    if (item === undefined || look[slot] === id) return;
    if (!item.isFree && !isPremium) {
      router.push(RoutePaths.premium);
      return;
    }
    setHasSaveFailed(false);
    void chefStore
      .getState()
      .save({ ...look, [slot]: id })
      .then((result) => setHasSaveFailed(!result.ok));
  };

  return { look, slot, items: chefCatalogue[slot], isPremium, hasSaveFailed, selectSlot: setSlot, selectItem };
};
