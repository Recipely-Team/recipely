import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { MEDIA_UPLOAD_QUALITY } from '@infrastructure/constants/media-upload';
import { PickSource } from '@presentation/base/utils/pick-source';
import { newestCameraFile } from '@presentation/base/photo-pick/newest-camera-file';
import { PhotoPickNotes } from '@presentation/base/photo-pick/photo-pick-notes';
import type { PickedPhoto } from '@presentation/base/photo-pick/picked-photo';
import type { RecoveredPhotos } from '@presentation/base/photo-pick/recovered-photos';

/** The shot on disk, turned upright and measured the way the picker would have done. */
const cameraPhotos = async (openedAt: number): Promise<PickedPhoto[]> => {
  const uri = newestCameraFile(openedAt);
  if (uri === null) return [];
  const photo = await manipulateAsync(uri, [], { compress: MEDIA_UPLOAD_QUALITY, format: SaveFormat.JPEG });
  return [{ uri: photo.uri, width: photo.width, height: photo.height }];
};

const galleryPhotos = async (): Promise<PickedPhoto[]> => {
  const result = await ImagePicker.getPendingResultAsync();
  if (result === null || 'code' in result || result.canceled) return [];
  return result.assets.map(({ uri, width, height }) => ({ uri, width, height }));
};

/**
 * The photo pick Android interrupted by closing the app, or null when there was none.
 *
 * @remarks
 * - **No note, nothing to do**: an ordinary start costs one read from the device.
 * - **The camera's photo is read from disk**, not asked for: Expo's
 *   `getPendingResultAsync` loses the answer when the whole process was closed
 *   (it restores its record of the open picker after the answer has come).
 * - **A gallery pick is only asked for**, so it may come back empty. Nothing is
 *   lost then but the choice, and the screen reopens to make it again.
 */
export const takeLostPhotos = async (): Promise<RecoveredPhotos | null> => {
  const note = await PhotoPickNotes.take();
  if (note === null) return null;
  const photos = note.source === PickSource.Camera ? await cameraPhotos(note.openedAt) : await galleryPhotos();
  return { note, photos };
};
