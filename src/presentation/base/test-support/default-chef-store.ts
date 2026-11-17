import { createStore, type StoreApi } from 'zustand/vanilla';
import { ok } from '@core/result/result-helpers';
import { defaultChefLook } from '@domain/chef/default-chef-look';
import type { ChefStore } from '@application/chef/chef-store-contract';

/** A chef store wearing the default look that never calls the backend — the render harness's default. */
export const defaultChefStore = (): StoreApi<ChefStore> =>
  createStore<ChefStore>(() => ({
    look: defaultChefLook,
    isPremium: false,
    hasLoaded: true,
    refresh: async () => undefined,
    save: async (look) => ok({ look, isPremium: false }),
    clear: () => undefined,
  }));
