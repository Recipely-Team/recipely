import { useCallback, useState } from 'react';
import { type Href, useFocusEffect, useRouter } from 'expo-router';
import { useStore } from 'zustand';
import type { Failure } from '@shared-kernel/core';
import { loadedItems } from '@application/store/paging/loaded-items';
import { StoreStatus } from '@application/store/store-status';
import { useStores } from '@presentation/bootstrap/use-stores';
import { RoutePaths } from '@presentation/base/constants';

/**
 * The Collections strip on Saved: the viewer's collections, opening one, and making one.
 *
 * @remarks
 * - **Re-read on every focus**, so counts and covers follow recipes filed elsewhere.
 */
export const useCollectionStrip = () => {
  const router = useRouter();
  const { collectionsStore } = useStores();
  const list = useStore(collectionsStore, (s) => s.collections);
  const [isNaming, setNaming] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void collectionsStore.getState().load();
    }, [collectionsStore]),
  );

  return {
    collections: loadedItems(list),
    isLoaded: list.status === StoreStatus.Loaded,
    hasMore: list.status === StoreStatus.Loaded && list.hasMore,
    isNaming,
    loadMore: () => void collectionsStore.getState().loadMore(),
    open: (collectionId: string) => router.push(RoutePaths.collection(collectionId) as Href),
    startNaming: () => setNaming(true),
    stopNaming: () => setNaming(false),
    create: async (name: string): Promise<Failure | null> => {
      const result = await collectionsStore.getState().create(name);
      if (!result.ok) return result.failure;
      setNaming(false);
      return null;
    },
  };
};
