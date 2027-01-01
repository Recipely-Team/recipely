import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { TimeUnits } from '@shared-kernel/core';
import { MEDIA_UPLOAD_QUALITY } from '@infrastructure/constants/media-upload';
import { PickSource } from '@presentation/base/utils/pick-source';
import { newestCameraFile } from '@presentation/base/photo-pick/newest-camera-file';
import { PhotoPickPurpose } from '@presentation/base/photo-pick/photo-pick-purpose';
import { PhotoPickNotes } from '@presentation/base/photo-pick/photo-pick-notes';
import type { PickedPhoto } from '@presentation/base/photo-pick/picked-photo';
import type { RecoveredPhotos } from '@presentation/base/photo-pick/recovered-photos';

/** Past this the user has moved on: reopening an old screen would only confuse. */
const NOTE_LIFETIME_MINUTES = 30;
const NOTE_LIFETIME_MS = NOTE_LIFETIME_MINUTES * TimeUnits.secondsPerMinute * TimeUnits.millisecondsPerSecond;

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
 * - **A photo that cannot be read counts as lost**, so the earlier photos and
 *   the text in the note still come back.
 * - **A profile photo is never brought back**: it goes public the moment it is
 *   sent, and the file on disk may be one the user turned down while cropping.
 */
export const takeLostPhotos = async (): Promise<RecoveredPhotos | null> => {
  const note = await PhotoPickNotes.take();
  if (note === null || Date.now() - note.openedAt > NOTE_LIFETIME_MS) return null;
  if (note.purpose === PhotoPickPurpose.Avatar) return { note, photos: [] };
  const read = note.source === PickSource.Camera ? cameraPhotos(note.openedAt) : galleryPhotos();
  return { note, photos: await read.catch(() => []) };
};
