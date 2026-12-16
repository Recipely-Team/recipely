import { useCallback, useEffect, useState } from 'react';
import { useStore } from 'zustand';
import type { RecipeEntity } from '@domain/recipes/recipe-entity';
import { useStores } from '@presentation/bootstrap/use-stores';
import { useIsSignedIn } from '@presentation/base/hooks/auth/use-is-signed-in';
import { useCookedPhotoDraft } from '@presentation/app/recipes/[recipeId]/hooks/cooked-photos/use-cooked-photo-draft';
import { CookedPhotoDraftStatus } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/cooked-photo-draft-status';
import type { CookedPhotoOffer } from '@presentation/app/recipes/[recipeId]/cook/model/cooked-photo-offer';
import { CharConstants } from '@core/constants';

/**
 * "Show how it turned out", after the last step.
 *
 * @remarks
 * - **Only where it can be taken up**: the flag is on, others can open the
 *   recipe, and the cook is signed in. Everyone else leaves at once, as before.
 * - **Every way out leaves cook mode** — shared, "Not now" or closed — except
 *   while the photo is being checked.
 */
export const useCookedPhotoOffer = (recipe: RecipeEntity | null, onExit: () => void): CookedPhotoOffer => {
  const { cookedPhotosStore } = useStores();
  const isEnabled = useStore(cookedPhotosStore, (s) => s.enabled === true);
  const isSignedIn = useIsSignedIn();
  const [isOpen, setOpen] = useState(false);
  const canOffer = isEnabled && isSignedIn && recipe?.isShareable === true;

  useEffect(() => {
    void cookedPhotosStore.getState().checkEnabled();
  }, [cookedPhotosStore]);

  const leave = useCallback((): void => {
    setOpen(false);
    onExit();
  }, [onExit]);
  const photo = useCookedPhotoDraft(recipe?.id ?? CharConstants.empty, leave);

  return {
    isOpen,
    photo,
    finish: useCallback(() => {
      if (canOffer) setOpen(true);
      else onExit();
    }, [canOffer, onExit]),
    decline: () => {
      if (photo.draft?.status !== CookedPhotoDraftStatus.Checking) leave();
    },
  };
};
