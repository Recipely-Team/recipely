import type { PhotoFile } from '@domain/cooked-photos/photo-file';
import type { CookedPhotoDraftStatusType } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/cooked-photo-draft-status';

/** A photo the cook picked and has not shared yet. */
export interface CookedPhotoDraft {
  photo: PhotoFile;
  status: CookedPhotoDraftStatusType;
  /** Why it was not shared, in the reader's language. */
  message: string | null;
}
