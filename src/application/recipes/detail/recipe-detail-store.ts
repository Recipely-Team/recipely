import type { StoreApi } from 'zustand/vanilla';
import { StoreStatus } from '@application/store/store-status';
import { createStore } from 'zustand/vanilla';
import { Numbers } from '@shared-kernel/core';
import { RequestEpoch } from '@application/store/request-epoch';
import { KeyedRequestEpoch } from '@application/store/keyed-request-epoch';
import type { RecipeDetailStore } from '@application/recipes/detail/recipe-detail-store-contract';
import type { GetRecipeUseCase } from '@application/recipes/detail/get-recipe-use-case';
import type { AddRecipePhotoUseCase } from '@application/recipes/photos/add-recipe-photo-use-case';
import type { RemoveRecipeMediaUseCase } from '@application/recipes/photos/remove-recipe-media-use-case';

interface RecipeDetailStoreDeps {
  getRecipe: GetRecipeUseCase;
  addRecipePhoto: AddRecipePhotoUseCase;
  removeRecipeMedia: RemoveRecipeMediaUseCase;
}

/**
 * Recipes opened on the detail page, by id, with the viewer's `likedByMe`.
 *
 * @remarks
 * - **Newest load wins, and a sign-out drops every load in flight**: a
 *   per-id epoch, invalidated by `clear()` / `remove()`, keeps a late answer
 *   from writing the previous account's like back, or an older answer over a newer one.
 * - **`reread` goes one recipe at a time, the one opened last first**: that is the one on screen, and a long
 *   session's cache is not a burst of requests. It is not counted as a view: nobody opened anything.
 */
export const configureRecipeDetailStore = (deps: RecipeDetailStoreDeps): StoreApi<RecipeDetailStore> => {
  const loads = new KeyedRequestEpoch();
  const rereads = new RequestEpoch();
  /** Ids by when each was last opened, newest last. */
  const opened = new Set<string>();

  return createStore<RecipeDetailStore>((set, get) => {
    const read = async (id: string, isView: boolean): Promise<void> => {
      // A re-entry refetches behind the cached recipe.
      const cached = get().byId[id];
      if (cached?.status !== StoreStatus.Loaded) {
        set({ byId: { ...get().byId, [id]: { status: StoreStatus.Loading } } });
      }
      const isCurrent = loads.start(id);
      // When it was asked for: a like or a note saved while it was on its way is newer than what it says.
      const askedAt = Date.now();
      const result = await deps.getRecipe.execute(id, isView);
      if (!isCurrent()) return;
      if (!result.ok) {
        // A failed refresh must not throw away a recipe already on screen.
        if (cached?.status !== StoreStatus.Loaded) {
          set({
            byId: { ...get().byId, [id]: { status: StoreStatus.Error, failure: result.failure } },
          });
        }
        return;
      }
      set({
        byId: {
          ...get().byId,
          [id]: { status: StoreStatus.Loaded, ...result.value, fetchedAt: askedAt },
        },
      });
    };

    return {
      byId: {},
      load: (id: string) => {
        opened.delete(id);
        opened.add(id);
        return read(id, true);
      },
      reread: async () => {
        const isCurrent = rereads.start();
        for (const id of [...opened].reverse()) {
          if (!isCurrent()) return;
          if (get().byId[id] !== undefined) await read(id, false);
        }
      },
      isPhotoBusy: false,

      addPhoto: async (recipeId, fileUri, fileName, mimeType) => {
        set({ isPhotoBusy: true });
        const result = await deps.addRecipePhoto.execute(recipeId, fileUri, fileName, mimeType);
        set({ isPhotoBusy: false });
        if (!result.ok) return result.failure;

        // Reload rather than append: one source of truth.
        await get().load(recipeId);
        return null;
      },

      removePhoto: async (recipeId, item) => {
        const cached = get().byId[recipeId];
        const recipe = cached?.status === StoreStatus.Loaded ? cached.recipe : null;
        set({ isPhotoBusy: true });
        const result = await deps.removeRecipeMedia.execute(recipeId, recipe, item);
        set({ isPhotoBusy: false });
        if (!result.ok) return result.failure;
        // Show the server answer at once; the reload refreshes the rest.
        if (result.value !== null) get().put(result.value);
        await get().load(recipeId);
        return null;
      },

      put: (recipe) => {
        // Newer than any read on its way: that one would bring "Only you can see this recipe" back.
        loads.invalidate(recipe.id);
        set((s) => {
          const cached = s.byId[recipe.id];
          const loaded = cached?.status === StoreStatus.Loaded ? cached : null;
          // The like is the cached one, so it keeps the cached age: a fresh stamp would let it rewind a newer like.
          const isLikedByMe = loaded?.likedByMe ?? false;
          const fetchedAt = loaded?.fetchedAt ?? Numbers.zero;
          return {
            byId: {
              ...s.byId,
              [recipe.id]: { ...loaded, status: StoreStatus.Loaded, recipe, likedByMe: isLikedByMe, fetchedAt },
            },
          };
        });
      },

      remove: (id) => {
        loads.invalidate(id);
        set((s) => {
          if (s.byId[id] === undefined) return s;
          const next = { ...s.byId };
          delete next[id];
          return { byId: next };
        });
      },
      clear: () => {
        loads.invalidate();
        rereads.invalidate();
        opened.clear();
        set({ byId: {} });
      },
    };
  });
};
