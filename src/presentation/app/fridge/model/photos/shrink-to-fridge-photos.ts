import type { FridgePhoto } from '@domain/fridge/scan/fridge-photo';
import type { PickedPhoto } from '@presentation/base/photo-pick/picked-photo';
import { shrinkForUpload } from '@presentation/base/utils/shrink-for-upload';
import { toFridgePhotos } from '@presentation/app/fridge/model/photos/to-fridge-photos';

/** Picked photos made small enough to upload, ready for the fridge scan. */
export const shrinkToFridgePhotos = async (photos: readonly PickedPhoto[]): Promise<FridgePhoto[]> =>
  toFridgePhotos(await Promise.all(photos.map(({ uri, width, height }) => shrinkForUpload({ uri, width, height }))));
