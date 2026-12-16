import { useEffect } from 'react';
import { useStore } from 'zustand';
import { StoreStatus } from '@application/store/store-status';
import type { PagedList } from '@application/store/paging/paged-list';
import type { CookedPhotoEntity } from '@domain/cooked-photos/cooked-photo-entity';
import type { RecipeEntity } from '@domain/recipes/recipe-entity';
import { useStores } from '@presentation/bootstrap/use-stores';

interface CookedPhotosModel {
  /** The flag is on and others can open this recipe; otherwise the section is not drawn. */
  isVisible: boolean;
  list: PagedList<CookedPhotoEntity>;
  reload: () => void;
  loadMore: () => void;
}

const IDLE: PagedList<CookedPhotoEntity> = { status: StoreStatus.Idle };

/**
 * A recipe's cooked photos, loaded when the page opens and again when the
 * reader signs in: what someone reported is left out of their list.
 */
export const useCookedPhotos = (recipe: RecipeEntity, userId: string | null): CookedPhotosModel => {
  const { cookedPhotosStore } = useStores();
  const recipeId = recipe.id;
  const isEnabled = useStore(cookedPhotosStore, (s) => s.enabled === true);
  const list = useStore(cookedPhotosStore, (s) => s.byRecipe[recipeId]) ?? IDLE;
  const isVisible = isEnabled && recipe.isShareable;

  useEffect(() => {
    void cookedPhotosStore.getState().checkEnabled();
  }, [cookedPhotosStore]);

  useEffect(() => {
    if (isVisible) void cookedPhotosStore.getState().load(recipeId);
  }, [cookedPhotosStore, isVisible, recipeId, userId]);

  return {
    isVisible,
    list,
    reload: () => void cookedPhotosStore.getState().load(recipeId),
    loadMore: () => void cookedPhotosStore.getState().loadMore(recipeId),
  };
};
