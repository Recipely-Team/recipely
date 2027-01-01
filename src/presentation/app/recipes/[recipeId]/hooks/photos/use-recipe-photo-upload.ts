import { useCallback, useState } from 'react';
import { useStore } from 'zustand';
import * as ImagePicker from 'expo-image-picker';
import { failureKeyMessage } from '@presentation/base/errors/failure-lookups';
import { RoutePaths } from '@presentation/base/constants';
import { useRecoveredPhotos } from '@presentation/base/hooks/photo-pick/use-recovered-photos';
import { launchPhotoPicker } from '@presentation/base/photo-pick/launch-photo-picker';
import { PhotoPickPurpose } from '@presentation/base/photo-pick/photo-pick-purpose';
import type { PickedPhoto } from '@presentation/base/photo-pick/picked-photo';
import { PickSource } from '@presentation/base/utils/pick-source';
import { askPickSource } from '@presentation/base/utils/ask-pick-source';
import type { RecipePhotoUpload } from '@presentation/app/recipes/[recipeId]/model/recipe-photo-upload';
import { showSuccessToast } from '@presentation/base/feedback/show-toast';
import { useTranslations } from '@presentation/i18n';
import { useStores } from '@presentation/bootstrap/use-stores';
import { Numbers } from '@shared-kernel/core';
import type { MediaItem } from '@domain/recipes/media/media-item';
import { uploadFileMeta } from '@presentation/base/utils/upload-file-meta';

/**
 * No `allowsEditing`, unlike the avatar.
 *
 * An avatar is cropped to a circle, so the square crop step earns itself. A
 * recipe photo is shown at the picture's own shape, and forcing a crop on the
 * way in would ask the cook to throw away the edges of a dish they framed.
 */
const RECIPE_FILE_PREFIX = 'recipe';

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: 'images',
  quality: 0.85,
};


/**
 * Adding and removing photos on a recipe the user owns.
 *
 * @remarks
 * - **Why the screen has this at all.** Photos are not part of the edit form:
 *   each add and remove is its own request, the cover included — which is how
 *   a website import's photo is taken off before it can be published.
 * - **Every failure reaches a dialog, none is a toast.** The server judges the
 *   photo before it stores it, so "that picture cannot go up" is an answer the
 *   user has to be able to read and act on; a toast that scrolls away is how a
 *   refusal becomes "the button does nothing". Success is a toast, because
 *   success is visible on the screen behind it.
 * - **The catalogue copy wins over the generic line.** A refused photo and a
 *   photo the server could not check are different sentences with different
 *   advice, and both arrive as message keys.
 */
export const useRecipePhotoUpload = (recipeId: string): RecipePhotoUpload => {
  const t = useTranslations();
  const { recipeDetailStore } = useStores();
  const addPhoto = useStore(recipeDetailStore, (s) => s.addPhoto);
  const removePhoto = useStore(recipeDetailStore, (s) => s.removePhoto);
  const isBusy = useStore(recipeDetailStore, (s) => s.isPhotoBusy);
  const [error, setError] = useState<string | null>(null);

  const upload = useCallback(
    async (photo: PickedPhoto | undefined): Promise<void> => {
      if (photo === undefined) return;
      const { fileName, mimeType } = uploadFileMeta(photo.uri, RECIPE_FILE_PREFIX, String(Date.now()));
      const failure = await addPhoto(recipeId, photo.uri, fileName, mimeType);
      if (failure !== null) {
        setError(failureKeyMessage(t, failure) ?? t.recipes.photoAddFailed);
        return;
      }
      showSuccessToast(t.recipes.photoAdded);
    },
    [addPhoto, recipeId, t],
  );
  useRecoveredPhotos(PhotoPickPurpose.RecipePhoto, recipeId, ({ photos }) => void upload(photos[Numbers.zero]));

  const launch = useCallback(
    async (source: PickSource): Promise<void> => {
      const permission =
        source === PickSource.Camera
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError(t.recipes.photoPermissionDenied);
        return;
      }

      const result = await launchPhotoPicker(source, PICKER_OPTIONS, {
        purpose: PhotoPickPurpose.RecipePhoto,
        route: RoutePaths.recipeDetail(recipeId),
        subjectId: recipeId,
      });
      if (!result.canceled) await upload(result.assets[Numbers.zero]);
    },
    [recipeId, t, upload],
  );

  const pickAndAdd = useCallback(async (): Promise<void> => {
    if (isBusy) return;
    const source = await askPickSource(t.recipes.addPhoto);
    if (source !== null) await launch(source);
  }, [isBusy, launch, t]);

  const remove = useCallback(
    async (item: MediaItem): Promise<void> => {
      if (isBusy) return;
      const failure = await removePhoto(recipeId, item);
      if (failure !== null) {
        setError(failureKeyMessage(t, failure) ?? t.recipes.photoRemoveFailed);
        return;
      }
      showSuccessToast(t.recipes.photoRemoved);
    },
    [isBusy, removePhoto, recipeId, t],
  );

  return { pickAndAdd, remove, isBusy, error, onDismissError: () => setError(null) };
};
