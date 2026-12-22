import { useStores } from '@presentation/bootstrap/use-stores';
import { toastStore } from '@presentation/base/feedback/toast-store';
import { SeverityType } from '@presentation/base/theme/colors/surfaces/severity-type';
import { useTranslations } from '@presentation/i18n';

/**
 * What happens right after a recipe is saved: the Save to sheet when the viewer has
 * collections to choose from, otherwise a "Saved" toast offering to start one.
 *
 * @remarks
 * - **Never a sheet with nothing in it** — a viewer who has not made a collection is not
 *   interrupted on every save; the toast's action opens the sheet when they want it.
 */
export const useOfferCollections = (): ((recipeId: string) => void) => {
  const t = useTranslations();
  const { saveToStore } = useStores();
  return (recipeId) => {
    void saveToStore.getState().offer(recipeId).then((isOffered) => {
      if (isOffered) return;
      toastStore.getState().show({
        severity: SeverityType.Neutral,
        message: t.collections.saved,
        actionLabel: t.collections.addToCollection,
        onAction: () => void saveToStore.getState().open(recipeId),
      });
    });
  };
};
