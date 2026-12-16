import type { CookedPhotoDraftModel } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/cooked-photo-draft-model';

/** The photo offer that closes cook mode. */
export interface CookedPhotoOffer {
  isOpen: boolean;
  photo: CookedPhotoDraftModel;
  /** Called on the last step: offers the photo, or leaves cook mode when there is nothing to offer. */
  finish: () => void;
  /** "Not now", and closing the sheet: leaves cook mode. */
  decline: () => void;
}
