import type { ImportFile } from '@domain/recipes/import-file/import-file';
import type { PickedPhoto } from '@presentation/base/photo-pick/picked-photo';
import { shrinkForUpload } from '@presentation/base/utils/shrink-for-upload';
import { toImportPages } from '@presentation/app/import-recipe/model/file/to-import-pages';

/** Picked photos made small enough to upload, as import pages in the order they were picked. */
export const shrinkToPages = async (photos: readonly PickedPhoto[]): Promise<ImportFile[]> =>
  toImportPages(
    await Promise.all(photos.map(({ uri, width, height }) => shrinkForUpload({ uri, width, height }))),
  );
