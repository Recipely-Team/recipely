import { useCallback, useState } from 'react';
import { type Href, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useStore } from 'zustand';
import type { Failure } from '@core/failure';
import { isNonEmptyString } from '@core/guards/type-guards';
import { loadedItems } from '@application/store/paging/loaded-items';
import { StoreStatus } from '@application/store/store-status';
import { ValueConstants } from '@core/constants';
import { useListSearch } from '@presentation/base/hooks/recipes/use-list-search';
import { useStores } from '@presentation/bootstrap/use-stores';
import { RoutePaths } from '@presentation/base/constants';
import { useSaveRecipe } from '@presentation/base/hooks/recipes/use-save-recipe';
import { CollectionSheet, type CollectionSheetType } from '@presentation/app/collections/model/collection-sheet';

/**
 * The collection page's state and actions: the collection from `?id=`, its recipes,
 * the More menu, rename and delete.
 *
 * @remarks
 * - **Re-read on every focus** — a recipe filed from its own page shows up on return.
 * - **Unsaving a recipe here takes it off the page**: it left every collection.
 */
export const useCollectionPage = () => {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const collectionId = isNonEmptyString(params.id) ? params.id : null;
  const { collectionPageStore, collectionsStore, savedRecipesStore } = useStores();
  const { toggleSave } = useSaveRecipe();
  const collection = useStore(collectionPageStore, (s) => (s.collectionId === collectionId ? s.collection : null));
  const failure = useStore(collectionPageStore, (s) => (s.collectionId === collectionId ? s.failure : null));
  const ownList = useStore(collectionPageStore, (s) => s.recipes);
  const search = useListSearch(collectionId);
  const recipesList = search.isSearching ? search.results : ownList;
  const [sheet, setSheet] = useState<CollectionSheetType>(CollectionSheet.None);
  const [isDeleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | undefined>(undefined);

  useFocusEffect(
    useCallback(() => {
      if (collectionId !== null) void collectionPageStore.getState().open(collectionId);
    }, [collectionPageStore, collectionId]),
  );

  const back = (): void => {
    if (router.canGoBack()) router.back();
    else router.replace(RoutePaths.myRecipes);
  };

  return {
    collectionId,
    collection,
    failure,
    search,
    isSearchOffered: search.isSearching || loadedItems(ownList).length > ValueConstants.zero,
    recipesList,
    recipes: loadedItems(recipesList),
    sheet,
    isDeleting,
    deleteError,
    back,
    browse: () => router.replace(RoutePaths.recipes),
    openRecipe: (recipeId: string) => router.push(RoutePaths.recipeDetail(recipeId) as Href),
    loadMore: () => (search.isSearching ? search.onLoadMore() : void collectionPageStore.getState().loadMore()),
    refresh: () => {
      if (search.isSearching) void search.refresh();
      if (collectionId !== null) void collectionPageStore.getState().open(collectionId);
    },
    toggleSave: (recipeId: string) =>
      void toggleSave(recipeId).then(() => {
        if (savedRecipesStore.getState().savedIds.has(recipeId)) return;
        collectionPageStore.getState().dropRecipe(recipeId);
        search.drop(recipeId);
      }),
    openMenu: () => setSheet(CollectionSheet.Menu),
    closeSheet: () => {
      setSheet(CollectionSheet.None);
      setDeleteError(undefined);
    },
    askRename: () => setSheet(CollectionSheet.Rename),
    askDelete: () => setSheet(CollectionSheet.Delete),
    rename: async (name: string): Promise<Failure | null> => {
      if (collectionId === null) return null;
      const result = await collectionsStore.getState().rename(collectionId, name);
      if (!result.ok) return result.failure;
      setSheet(CollectionSheet.None);
      return null;
    },
    confirmDelete: async (deleteFailedCopy: string): Promise<void> => {
      if (collectionId === null) return;
      setDeleting(true);
      const removed = await collectionsStore.getState().remove(collectionId);
      setDeleting(false);
      if (removed !== null) {
        setDeleteError(deleteFailedCopy);
        return;
      }
      setSheet(CollectionSheet.None);
      back();
    },
    isLoadingFirst: recipesList.status === StoreStatus.Idle || recipesList.status === StoreStatus.Loading,
  };
};
