import * as ImagePicker from 'expo-image-picker';
import { Chars } from '@shared-kernel/core';
import { isAndroid } from '@infrastructure/constants/platform';
import { PickSource } from '@presentation/base/utils/pick-source';
import type { PhotoPickNote } from '@presentation/base/photo-pick/photo-pick-note';
import { PhotoPickNotes } from '@presentation/base/photo-pick/photo-pick-notes';

/** What the pick is for; the rest of the note only where the screen holds something worth keeping. */
type PhotoPickTarget = Pick<PhotoPickNote, 'purpose' | 'route' | 'subjectId'> &
  Partial<Pick<PhotoPickNote, 'keptUris' | 'text' | 'meal'>>;

/**
 * Opens the camera or the gallery. The one place in the app that does.
 *
 * @remarks
 * - **Android may close Recipely while the camera is open**, when the phone is
 *   short of memory. The photo then comes back to a fresh app that no longer
 *   knows why it was taken, so what it is for is written down first;
 *   `useLostPhotoRecovery` reads it after the restart.
 * - **An answer that reaches us clears the note**, whether a photo, a cancel
 *   or an error: a note left behind means the app was closed.
 */
export const launchPhotoPicker = async (
  source: PickSource,
  options: ImagePicker.ImagePickerOptions,
  target: PhotoPickTarget,
): Promise<ImagePicker.ImagePickerResult> => {
  const open = (): Promise<ImagePicker.ImagePickerResult> =>
    source === PickSource.Camera ? ImagePicker.launchCameraAsync(options) : ImagePicker.launchImageLibraryAsync(options);
  if (!isAndroid()) return open();
  await PhotoPickNotes.save({ source, openedAt: Date.now(), keptUris: [], text: Chars.empty, meal: null, ...target });
  return open().finally(PhotoPickNotes.clear);
};
