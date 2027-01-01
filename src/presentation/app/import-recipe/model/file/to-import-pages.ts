import type { ImportFile } from '@domain/recipes/import-file/import-file';
import { ImportFileMimeType } from '@domain/recipes/import-file/import-file-mime-type';

const PAGE_FILE_PREFIX = 'page-';
const JPEG_EXTENSION = '.jpg';

/** Shrunk local photos, named as the pages of one import. Their size is unknown until they are read. */
export const toImportPages = (uris: readonly string[]): ImportFile[] => {
  const stamp = Date.now();
  return uris.map((uri, index) => ({
    uri,
    fileName: `${PAGE_FILE_PREFIX}${stamp}-${index}${JPEG_EXTENSION}`,
    mimeType: ImportFileMimeType.Jpeg,
    sizeBytes: null,
  }));
};
