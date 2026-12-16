import { useState } from 'react';
import type { Failure } from '@core/failure';
import type { CookedPhotoReportReasonType } from '@domain/cooked-photos/cooked-photo-report-reason';
import { useStores } from '@presentation/bootstrap/use-stores';
import { failureContent } from '@presentation/base/errors/failure-lookups';
import { showSuccessToast } from '@presentation/base/feedback/show-toast';
import { useTranslations } from '@presentation/i18n';

interface CookedPhotoRemoval {
  isBusy: boolean;
  /** Why the last try failed, for the sheet that is still open. */
  error: string | undefined;
  clearError: () => void;
  remove: (photoId: string) => Promise<void>;
  report: (photoId: string, reason: CookedPhotoReportReasonType) => Promise<void>;
}

/**
 * The two ways a photo leaves the viewer's list: taken down, or reported.
 * `onGone` closes the viewer first, because a toast is drawn under a modal.
 */
export const useCookedPhotoRemoval = (recipeId: string, onGone: () => void): CookedPhotoRemoval => {
  const t = useTranslations();
  const { cookedPhotosStore } = useStores();
  const [isBusy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  const run = async (request: () => Promise<Failure | null>, doneMessage: string): Promise<void> => {
    if (isBusy) return;
    setBusy(true);
    setError(undefined);
    const failure = await request();
    setBusy(false);
    if (failure !== null) {
      setError(failureContent(t, failure).body);
      return;
    }
    onGone();
    showSuccessToast(doneMessage);
  };

  return {
    isBusy,
    error,
    clearError: () => setError(undefined),
    remove: (photoId) => run(() => cookedPhotosStore.getState().remove(recipeId, photoId), t.recipes.photoRemoved),
    report: (photoId, reason) =>
      run(() => cookedPhotosStore.getState().report(recipeId, photoId, reason), t.cookedPhotos.reported),
  };
};
