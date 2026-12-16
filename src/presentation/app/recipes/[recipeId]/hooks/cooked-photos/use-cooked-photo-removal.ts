import type { CookedPhotoEntity } from '@domain/cooked-photos/cooked-photo-entity';
import type { CookedPhotoReportReasonType } from '@domain/cooked-photos/cooked-photo-report-reason';
import { useStores } from '@presentation/bootstrap/use-stores';
import { useSheetRequest } from '@presentation/base/hooks/interaction/use-sheet-request';
import { withName } from '@presentation/base/utils/with-name';
import { useTranslations } from '@presentation/i18n';

/** The ways a photo leaves the viewer's list: taken down, reported, or its cook blocked. */
export const useCookedPhotoRemoval = (recipeId: string, onGone: () => void) => {
  const t = useTranslations();
  const { cookedPhotosStore, blocksStore } = useStores();
  const { isBusy, error, clearError, run } = useSheetRequest(onGone);

  return {
    isBusy,
    error,
    clearError,
    remove: (photoId: string) => run(() => cookedPhotosStore.getState().remove(recipeId, photoId), t.recipes.photoRemoved),
    report: (photoId: string, reason: CookedPhotoReportReasonType) =>
      run(() => cookedPhotosStore.getState().report(recipeId, photoId, reason), t.cookedPhotos.reported),
    blockCook: (photo: CookedPhotoEntity) =>
      run(() => blocksStore.getState().block(photo.cookId), withName(t.blocks.blocked, photo.cookDisplayName)),
  };
};
