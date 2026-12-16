import type { StoreApi } from 'zustand/vanilla';
import { createStore } from 'zustand/vanilla';
import type { CookedPhotoEntity } from '@domain/cooked-photos/cooked-photo-entity';
import { StoreStatus } from '@application/store/store-status';
import { RequestEpoch } from '@application/store/request-epoch';
import { PagedListLoader } from '@application/store/paging/paged-list-loader';
import type { PagedList } from '@application/store/paging/paged-list';
import type { CookedPhotosStore } from '@application/cooked-photos/cooked-photos-store-contract';
import type { ListCookedPhotosUseCase } from '@application/cooked-photos/list-cooked-photos-use-case';
import type { AddCookedPhotoUseCase } from '@application/cooked-photos/add-cooked-photo-use-case';
import type { RemoveCookedPhotoUseCase } from '@application/cooked-photos/remove-cooked-photo-use-case';
import type { ReportCookedPhotoUseCase } from '@application/cooked-photos/report-cooked-photo-use-case';

interface CookedPhotosStoreDeps {
  /** The `cookedPhotos` flag (admin override, else build value). */
  isEnabled: () => Promise<boolean>;
  list: ListCookedPhotosUseCase;
  add: AddCookedPhotoUseCase;
  remove: RemoveCookedPhotoUseCase;
  report: ReportCookedPhotoUseCase;
}

const IDLE: PagedList<CookedPhotoEntity> = { status: StoreStatus.Idle };
const photoKey = (photo: CookedPhotoEntity): string => photo.id;

/**
 * **"I cooked this" photos** — one paged list per recipe.
 *
 * @remarks
 * - **Nothing is optimistic.** A photo appears once the server has checked and
 *   stored it, and leaves once the server agreed.
 * - **A photo added before the list loaded** (cook mode opened from a link, a
 *   failed first page) reloads the list instead, so it is not lost from view.
 * - **`clear()` on sign-out** drops the lists and every answer still in flight;
 *   the flag is per launch and stays.
 */
export const configureCookedPhotosStore = (deps: CookedPhotosStoreDeps): StoreApi<CookedPhotosStore> => {
  const loaders = new Map<string, PagedListLoader<CookedPhotoEntity>>();
  const sessions = new RequestEpoch();
  let isSessionCurrent = sessions.start();
  let asking: Promise<void> | null = null;

  return createStore<CookedPhotosStore>((set, get) => {
    const listOf = (recipeId: string): PagedList<CookedPhotoEntity> => get().byRecipe[recipeId] ?? IDLE;

    const loaderFor = (recipeId: string): PagedListLoader<CookedPhotoEntity> => {
      const existing = loaders.get(recipeId);
      if (existing !== undefined) return existing;
      const loader = new PagedListLoader<CookedPhotoEntity>(
        () => listOf(recipeId),
        (list) => set((state) => ({ byRecipe: { ...state.byRecipe, [recipeId]: list } })),
        photoKey,
      );
      loaders.set(recipeId, loader);
      return loader;
    };

    return {
      enabled: null,
      byRecipe: {},
      checkEnabled: () => {
        asking ??= deps.isEnabled().then((isOn) => set({ enabled: isOn }));
        return asking;
      },
      load: async (recipeId) => {
        await loaderFor(recipeId).refresh((page) => deps.list.execute(recipeId, page));
      },
      loadMore: (recipeId) => loaderFor(recipeId).loadMore(),
      add: async (recipeId, photo) => {
        const isCurrent = isSessionCurrent;
        const result = await deps.add.execute(recipeId, photo);
        if (!result.ok) return result.failure;
        if (!isCurrent()) return null;
        if (listOf(recipeId).status === StoreStatus.Loaded) loaderFor(recipeId).upsertItem(result.value);
        else void get().load(recipeId);
        return null;
      },
      remove: async (recipeId, photoId) => {
        const isCurrent = isSessionCurrent;
        const result = await deps.remove.execute(recipeId, photoId);
        if (!result.ok) return result.failure;
        if (isCurrent()) loaderFor(recipeId).removeItem(photoId);
        return null;
      },
      report: async (recipeId, photoId, reason) => {
        const isCurrent = isSessionCurrent;
        const result = await deps.report.execute(recipeId, photoId, reason);
        if (!result.ok) return result.failure;
        if (isCurrent()) loaderFor(recipeId).removeItem(photoId);
        return null;
      },
      removeCook: (userId) => loaders.forEach((loader) => loader.removeWhere((photo) => photo.isCookedBy(userId))),
      clear: () => {
        isSessionCurrent = sessions.start();
        loaders.forEach((loader) => loader.reset());
        loaders.clear();
        set({ byRecipe: {} });
      },
    };
  });
};
