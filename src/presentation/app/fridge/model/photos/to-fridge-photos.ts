import type { FridgePhoto } from '@domain/fridge/scan/fridge-photo';
import { uploadFileMeta } from '@presentation/base/utils/upload-file-meta';

const FRIDGE_FILE_PREFIX = 'fridge';

/** Shrunk local photos, named for the fridge scan's upload. */
export const toFridgePhotos = (uris: readonly string[]): FridgePhoto[] => {
  const stamp = String(Date.now());
  return uris.map((uri, index) => ({ uri, ...uploadFileMeta(uri, FRIDGE_FILE_PREFIX, `${stamp}-${index}`) }));
};
