import type { MediaItem } from '@domain/recipes/media/media-item';
import { MediaType } from '@domain/recipes/media/media-type';
import type { PickedPhoto } from '@presentation/base/photo-pick/picked-photo';
import { shrinkForUpload } from '@presentation/base/utils/shrink-for-upload';

/** Picked photos made small enough to upload, as the editor's media in the order they were picked. */
export const shrinkToMedia = async (photos: readonly PickedPhoto[]): Promise<MediaItem[]> => {
  const urls = await Promise.all(photos.map(({ uri, width, height }) => shrinkForUpload({ uri, width, height })));
  return urls.map((url) => ({ type: MediaType.Image, url }));
};
