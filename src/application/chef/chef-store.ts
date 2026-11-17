import { createStore } from 'zustand/vanilla';
import type { StoreApi } from 'zustand/vanilla';
import { defaultChefLook } from '@domain/chef/default-chef-look';
import type { ChefStore } from '@application/chef/chef-store-contract';
import type { LoadChefLookUseCase } from '@application/chef/load-chef-look-use-case';
import type { SaveChefLookUseCase } from '@application/chef/save-chef-look-use-case';

interface ChefStoreDeps {
  load: LoadChefLookUseCase;
  save: SaveChefLookUseCase;
}

/**
 * The user's chef look.
 *
 * @remarks
 * - **Optimistic save.** The wardrobe's preview and the assistant change the
 *   moment an item is tapped; a refused save (premium, offline) puts the
 *   previous look back and returns the failure for the screen to show.
 * - **Cleared with the session**, because the look belongs to one account.
 */
export const configureChefStore = (deps: ChefStoreDeps): StoreApi<ChefStore> =>
  createStore<ChefStore>((set, get) => {
    let asking: Promise<void> | null = null;
    return {
      look: defaultChefLook,
      isPremium: false,
      hasLoaded: false,
      refresh: () => {
        asking ??= deps.load.execute().then((result) => {
          asking = null;
          if (result.ok) set({ look: result.value.look, isPremium: result.value.isPremium, hasLoaded: true });
        });
        return asking;
      },
      save: async (look) => {
        const previous = get().look;
        set({ look });
        const result = await deps.save.execute(look);
        if (result.ok) set({ look: result.value.look, isPremium: result.value.isPremium, hasLoaded: true });
        else set({ look: previous });
        return result;
      },
      clear: () => set({ look: defaultChefLook, isPremium: false, hasLoaded: false }),
    };
  });
