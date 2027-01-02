import { useCallback, useRef } from 'react';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import type { ImportFile } from '@domain/recipes/import-file/import-file';
import { ImportFileLimits } from '@domain/recipes/import-file/import-file-limits';
import { ImportFileMimeType } from '@domain/recipes/import-file/import-file-mime-type';
import { PickSource } from '@presentation/base/utils/pick-source';
import { launchPhotoPicker } from '@presentation/base/photo-pick/launch-photo-picker';
import { PhotoPickPurpose } from '@presentation/base/photo-pick/photo-pick-purpose';
import { RoutePaths } from '@presentation/base/constants';
import { shrinkToPages } from '@presentation/app/import-recipe/model/file/shrink-to-pages';
import type { ImportPickScreen } from '@presentation/app/import-recipe/model/file/import-pick-screen';
import type { PickImportFilesCallback } from '@presentation/app/import-recipe/model/file/pick-import-files';
import { Numbers } from '@shared-kernel/core';
import { PhotoPickFeedback } from '@presentation/base/feedback/photo-pick-feedback';

// No `quality`: `shrinkForUpload` owns the one re-encode.
const LIBRARY_OPTIONS: ImagePicker.ImagePickerOptions = {
  allowsMultipleSelection: true,
  orderedSelection: true,
  selectionLimit: ImportFileLimits.maxImages,
  mediaTypes: 'images',
};
const CAMERA_OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: 'images' };

/** A PDF, or photos from the camera or library shrunk for upload; a throw is reported and picks nothing. */
const pickImportFiles = async (source: PickSource, screen: ImportPickScreen): Promise<ImportFile[]> => {
  try {
    if (source === PickSource.File) {
      const doc = await DocumentPicker.getDocumentAsync({ type: ImportFileMimeType.Pdf, copyToCacheDirectory: true, multiple: false });
      const asset = doc.canceled ? undefined : doc.assets[Numbers.zero];
      if (asset === undefined) return [];
      return [{ uri: asset.uri, fileName: asset.name, mimeType: ImportFileMimeType.Pdf, sizeBytes: asset.size ?? null }];
    }
    const isCamera = source === PickSource.Camera;
    const permission = isCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      PhotoPickFeedback.permissionDenied();
      return [];
    }
    const result = await launchPhotoPicker(source, isCamera ? CAMERA_OPTIONS : LIBRARY_OPTIONS, {
      purpose: PhotoPickPurpose.ImportPages,
      route: RoutePaths.importRecipeFromFile,
      subjectId: null,
      keptUris: screen.pageUris,
      text: screen.note,
    });
    return result.canceled ? [] : await shrinkToPages(result.assets);
  } catch {
    PhotoPickFeedback.failed();
    return [];
  }
};

/**
 * The phone's page picker: the camera, or photos from the library in the
 * order they were tapped.
 *
 * @remarks
 * - **A PDF comes from the device's files** through `expo-document-picker`;
 *   the web half reads one through the browser's own file input.
 * - **Every page leaves as a JPEG** through `shrinkForUpload`: a HEIC capture
 *   becomes a format every reader takes, and a 4000px photo stops being
 *   several megabytes. Its size is unknown after the re-encode, so the
 *   server's limit is the backstop.
 * - **One flight at a time**, as in the recipe editor's photo picker.
 */
export const usePickImportFiles = (): PickImportFilesCallback => {
  const busy = useRef(false);

  return useCallback(async (source: PickSource, screen: ImportPickScreen): Promise<ImportFile[]> => {
    if (busy.current) return [];
    busy.current = true;
    return pickImportFiles(source, screen).finally(() => {
      busy.current = false;
    });
  }, []);
};
