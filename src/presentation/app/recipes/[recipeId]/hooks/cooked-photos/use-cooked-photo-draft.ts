import { useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { ErrorMessageKey, type Failure } from '@core/failure';
import { ValueConstants } from '@core/constants';
import { useStores } from '@presentation/bootstrap/use-stores';
import { failureContent } from '@presentation/base/errors/failure-lookups';
import { showWarningToast } from '@presentation/base/feedback/show-toast';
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
    const result = isCamera
      ? await ImagePicker.launchCameraAsync(PICKER_OPTIONS)
      : await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS);
    const asset = result.canceled ? undefined : result.assets[ValueConstants.zero];
    if (asset === undefined) return;
    const photo = { uri: asset.uri, ...uploadFileMeta(asset.uri, FILE_PREFIX, String(Date.now())) };
    setDraft({ photo, status: CookedPhotoDraftStatus.Ready, message: null });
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
