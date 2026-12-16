import type { CookedPhotoDraft } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/cooked-photo-draft';

/** What `useCookedPhotoDraft` hands a sheet. */
export interface CookedPhotoDraftModel {
  draft: CookedPhotoDraft | null;
  /** Asks for the camera or the library; also "Choose another". Backing out keeps the photo already picked. */
  pick: () => Promise<void>;
  share: () => Promise<void>;
  /** Drops the photo; ignored while it is being checked. */
  discard: () => void;
}
