import type { ImportFile } from '@domain/recipes/import-file/import-file';
import type { ImportPickScreen } from '@presentation/app/import-recipe/model/file/import-pick-screen';
import type { PickSource } from '@presentation/base/utils/pick-source';

/**
 * Opens the platform's picker and resolves with what was chosen, or an empty
 * list when the user backed out. The one signature both halves of
 * `use-pick-import-files` return.
 */
export type PickImportFilesCallback = (source: PickSource, screen: ImportPickScreen) => Promise<ImportFile[]>;
