import type { StoreApi } from 'zustand/vanilla';
import { createStore } from 'zustand/vanilla';
import { NotFoundFailure } from '@core/failure';
import { ErrorMessageKey } from '@core/failure/error-message-key';
import { DiagnosticMessage } from '@core/failure/diagnostic-message';
import { StoreStatus } from '@application/store/store-status';
import { RequestEpoch } from '@application/store/request-epoch';
import { PagedListLoader } from '@application/store/paging/paged-list-loader';
import type { CollectionPageStore } from '@application/collections/page/collection-page-store-contract';
import type { GetCollectionUseCase } from '@application/collections/page/get-collection-use-case';
import type { ListCollectionRecipesUseCase } from '@application/collections/page/list-collection-recipes-use-case';

interface CollectionPageStoreDeps {
  get: GetCollectionUseCase;
  recipes: ListCollectionRecipesUseCase;
  /** Every recipe in a collection is saved: the bookmarks on its cards say so. */
  markSaved: (recipeIds: readonly string[]) => void;
}

/**
 * The open collection page: its header and its recipes, newest filed first.
 *
 * @remarks
 * - **One collection at a time.** Opening another drops the old rows; re-opening the same keeps them.
 */
export const configureCollectionPageStore = (deps: CollectionPageStoreDeps): StoreApi<CollectionPageStore> => {
  const sessions = new RequestEpoch();
  let isSessionCurrent = sessions.start();

  return createStore<CollectionPageStore>((set, get) => {
    const loader = new PagedListLoader(
      () => get().recipes,
      (recipes) => {
        set({ recipes });
        if (recipes.status === StoreStatus.Loaded) deps.markSaved(recipes.items.map((recipe) => recipe.id));
      },
      (recipe) => recipe.id,
    );

    return {
      collectionId: null,
      collection: null,
      failure: null,
      recipes: { status: StoreStatus.Idle },
      open: async (collectionId) => {
        if (get().collectionId !== collectionId) {
          loader.reset();
          set({ collectionId, collection: null, failure: null });
        }
        const isCurrent = isSessionCurrent;
        const [header] = await Promise.all([
          deps.get.execute(collectionId),
          loader.refresh((page) => deps.recipes.execute(collectionId, page)),
        ]);
        if (!isCurrent() || get().collectionId !== collectionId) return;
        set(header.ok ? { collection: header.value, failure: null } : { failure: header.failure });
      },
      loadMore: () => loader.loadMore(),
      dropRecipe: (recipeId) => {
        const before = get().recipes;
        loader.removeItem(recipeId);
        const { collection } = get();
        if (collection === null || get().recipes === before) return;
        void deps.get.execute(collection.id).then((header) => {
          if (header.ok && get().collectionId === header.value.id) set({ collection: header.value });
        });
      },
      applyChange: (collectionId, renamed) => {
        if (get().collectionId !== collectionId) return;
        if (renamed !== null) {
          set({ collection: renamed });
          return;
        }
        set({ collection: null, failure: new NotFoundFailure(DiagnosticMessage.entity.collection.deleted, ErrorMessageKey.collectionNotFound) });
      },
      clear: () => {
        isSessionCurrent = sessions.start();
        loader.reset();
        set({ collectionId: null, collection: null, failure: null });
      },
    };
  });
};
