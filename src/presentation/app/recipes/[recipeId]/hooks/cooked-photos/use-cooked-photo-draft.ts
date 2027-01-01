import { useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { type Failure, Numbers } from '@shared-kernel/core';
import { ErrorMessageKey } from '@core/failure';
import { useStores } from '@presentation/bootstrap/use-stores';
import { failureContent } from '@presentation/base/errors/failure-lookups';
import { showWarningToast } from '@presentation/base/feedback/show-toast';
import { RoutePaths } from '@presentation/base/constants';
import { useRecoveredPhotos } from '@presentation/base/hooks/photo-pick/use-recovered-photos';
import { launchPhotoPicker } from '@presentation/base/photo-pick/launch-photo-picker';
import { PhotoPickPurpose } from '@presentation/base/photo-pick/photo-pick-purpose';
import type { PickedPhoto } from '@presentation/base/photo-pick/picked-photo';
import { PickSource } from '@presentation/base/utils/pick-source';
import { askPickSource } from '@presentation/base/utils/ask-pick-source';
import { uploadFileMeta } from '@presentation/base/utils/upload-file-meta';
import type { CookedPhotoDraft } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/cooked-photo-draft';
import type { CookedPhotoDraftModel } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/cooked-photo-draft-model';
import { CookedPhotoDraftStatus } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/cooked-photo-draft-status';
import { useTranslations } from '@presentation/i18n';

/** No crop step: the dish is shown at the shape the cook framed it. */
const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: 'images', quality: 0.85 };
const FILE_PREFIX = 'cooked';

const draftStatusFor = (failure: Failure): CookedPhotoDraft['status'] =>
  failure.messageKey === ErrorMessageKey.photoRejected ? CookedPhotoDraftStatus.Rejected : CookedPhotoDraftStatus.Failed;

/**
 * Picking a photo of the cooked dish and sharing it on a recipe.
 *
 * @remarks
 * - **A refusal keeps the photo on screen** with the reason under it; only a
 *   rejected picture rules itself out, anything else can be tried again.
 * - **No closing while it is checked**: the answer may be a refusal the cook
 *   has to see.
 */
export const useCookedPhotoDraft = (recipeId: string, onShared: () => void): CookedPhotoDraftModel => {
  const t = useTranslations();
  const { cookedPhotosStore } = useStores();
  const [draft, setDraft] = useState<CookedPhotoDraft | null>(null);
  const isChecking = draft?.status === CookedPhotoDraftStatus.Checking;

  const show = (picked: PickedPhoto | undefined): void => {
    if (picked === undefined) return;
    const photo = { uri: picked.uri, ...uploadFileMeta(picked.uri, FILE_PREFIX, String(Date.now())) };
    setDraft({ photo, status: CookedPhotoDraftStatus.Ready, message: null });
  };
  useRecoveredPhotos(PhotoPickPurpose.CookedPhoto, recipeId, ({ photos }) => show(photos[Numbers.zero]));

  const pick = async (): Promise<void> => {
    if (isChecking) return;
    const source = await askPickSource(t.cookedPhotos.addPhoto);
    if (source === null) return;
    const isCamera = source === PickSource.Camera;
    const permission = isCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showWarningToast(t.recipes.photoPermissionDenied);
      return;
    }
    const result = await launchPhotoPicker(source, PICKER_OPTIONS, {
      purpose: PhotoPickPurpose.CookedPhoto,
      route: RoutePaths.recipeDetail(recipeId),
      subjectId: recipeId,
    });
    if (!result.canceled) show(result.assets[Numbers.zero]);
  };

  const share = async (): Promise<void> => {
    if (draft === null || isChecking) return;
    const { photo } = draft;
    setDraft({ photo, status: CookedPhotoDraftStatus.Checking, message: null });
    const failure = await cookedPhotosStore.getState().add(recipeId, photo);
    if (failure !== null) {
      setDraft({ photo, status: draftStatusFor(failure), message: failureContent(t, failure).body });
      return;
    }
    setDraft(null);
    onShared();
  };

  return {
    draft,
    pick,
    share,
    discard: () => {
      if (!isChecking) setDraft(null);
    },
  };
};
