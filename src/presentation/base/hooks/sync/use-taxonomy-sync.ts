import type { StoreApi } from 'zustand/vanilla';
import { useEffect } from 'react';
import type { AuthStore } from '@application/auth/auth-store-contract';
import type { TaxonomyStore } from '@application/recipes/taxonomy/taxonomy-store-contract';

/**
 * Keeps the backend cuisine + category catalogs loaded. Loads on mount for
 * everyone — the taxonomy endpoints are public (guest browsing) — and retries
 * via `load()` (idempotent) whenever the auth state changes. A language switch
 * re-reads them through `createRereadInNewLanguage`.
 */
export const useTaxonomySync = (taxonomyStore: StoreApi<TaxonomyStore>, authStore: StoreApi<AuthStore>): void => {
  useEffect(() => {
    void taxonomyStore.getState().load();
    return authStore.subscribe(() => {
      void taxonomyStore.getState().load();
    });
  }, [taxonomyStore, authStore]);
};
