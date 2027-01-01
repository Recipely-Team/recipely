import { Directory, File, Paths } from 'expo-file-system';
import { Numbers } from '@shared-kernel/core';

/** Where `expo-image-picker` has the camera write its picture. */
const CAMERA_FOLDER = 'ImagePicker';

/**
 * The picture the camera wrote after `since` (epoch ms), or null.
 *
 * @remarks
 * - **The camera app writes straight into our cache folder**, so the picture is
 *   there even when Android closed Recipely before it could be told.
 * - **An empty file is a cancelled shot**: the picker creates it up front.
 */
export const newestCameraFile = (since: number): string | null => {
  const folder = new Directory(Paths.cache, CAMERA_FOLDER);
  if (!folder.exists) return null;
  const files = folder
    .list()
    .filter((entry): entry is File => entry instanceof File && entry.size > Numbers.zero)
    .map((file) => ({ uri: file.uri, writtenAt: file.modificationTime ?? Numbers.zero }))
    .filter((file) => file.writtenAt >= since)
    .sort((a, b) => b.writtenAt - a.writtenAt);
  return files[Numbers.zero]?.uri ?? null;
};
