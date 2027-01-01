import { useCallback, useRef } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { Numbers } from '@shared-kernel/core';
import type { FridgePhoto } from '@domain/fridge/scan/fridge-photo';
import { PickSource } from '@presentation/base/utils/pick-source';
import { FridgeLimits } from '@domain/fridge/fridge-limits';
import { RoutePaths } from '@presentation/base/constants';
import { launchPhotoPicker } from '@presentation/base/photo-pick/launch-photo-picker';
import { PhotoPickPurpose } from '@presentation/base/photo-pick/photo-pick-purpose';
import { shrinkToFridgePhotos } from '@presentation/app/fridge/model/photos/shrink-to-fridge-photos';
import type { FridgeFlowState } from '@presentation/app/fridge/model/flow/fridge-flow-state';
import { PhotoPickFeedback } from '@presentation/base/feedback/photo-pick-feedback';

const CAMERA_OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: 'images' };

/** What the screen already holds: it sets the room left, and a restart must not lose it. */
type HeldPhotos = Pick<FridgeFlowState, 'photos' | 'note'>;

/** Camera or library, shrunk and named for upload; a throw is reported and picks nothing. */
const pickFridgePhotos = async (source: PickSource, held: HeldPhotos): Promise<FridgePhoto[]> => {
  const room = FridgeLimits.photosMax - held.photos.length;
  try {
    const isCamera = source === PickSource.Camera;
    const permission = isCamera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      PhotoPickFeedback.permissionDenied();
      return [];
    }
    const options = isCamera
      ? CAMERA_OPTIONS
      : { ...CAMERA_OPTIONS, allowsMultipleSelection: room > Numbers.one, orderedSelection: true, selectionLimit: room };
    const result = await launchPhotoPicker(source, options, {
      purpose: PhotoPickPurpose.Fridge,
      route: RoutePaths.fridge,
      subjectId: null,
      keptUris: held.photos.map((photo) => photo.uri),
      text: held.note,
    });
    return result.canceled ? [] : await shrinkToFridgePhotos(result.assets.slice(Numbers.zero, room));
  } catch {
    PhotoPickFeedback.failed();
    return [];
  }
};

/**
 * Camera or library → shrunk local photos for the fridge scan, at most what still fits.
 *
 * @remarks
 * - **The diary's meal-photo path, for up to three**: the same picker,
 *   permission prompts, `shrinkForUpload` (long edge 1600 px, JPEG) and
 *   `uploadFileMeta`; the library allows several at once (`selectionLimit`).
 * - **A refused permission says so and offers Settings** (`PhotoPickFeedback`);
 *   the other source stays available.
 * - **Nothing leaves the device here** — the photos wait in the screen until
 *   "Find ingredients".
 * - **One picker at a time**: a second tap while one is open does nothing.
 */
export const useFridgePhotoPick = (): ((source: PickSource, held: HeldPhotos) => Promise<FridgePhoto[]>) => {
  const busy = useRef(false);
  return useCallback(async (source: PickSource, held: HeldPhotos): Promise<FridgePhoto[]> => {
    if (busy.current || held.photos.length >= FridgeLimits.photosMax) return [];
    busy.current = true;
    return pickFridgePhotos(source, held).finally(() => {
      busy.current = false;
    });
  }, []);
};
