import { CharConstants, ValueConstants } from '@core/constants';
import { cookingSessionStore } from '@application/recipes/cooking/cooking-session-store';
import { RoutePaths } from '@presentation/base/constants';
import { COOKING_CARD_PATH } from '@presentation/navigation/cooking-card-link';

const CARD_LINK = new RegExp(`^(?:[a-z][a-z0-9+.-]*:)?/*${COOKING_CARD_PATH}/([^/?]+)/?(?:\\?(?:.*&)?step=(\\d+))?`, 'i');

/**
 * Where a tap on the lock-screen card goes, or null when the link is not the card's.
 *
 * @remarks
 * - **Cooking mode still open: nowhere.** The empty path makes expo-router stay put; pushing would
 *   stack a second cooking screen on the first.
 * - **Closed since** (the phone ended the app): cooking mode, at the step the card shows.
 * - **Without a step** the card only had a timer, so the recipe page answers.
 */
export const cookingCardRoute = (path: string): string | null => {
  const match = CARD_LINK.exec(path);
  const id = match?.[ValueConstants.one];
  if (id === undefined) return null;
  const recipeId = decodeURIComponent(id);
  const step = match?.[ValueConstants.two];
  if (step === undefined) return RoutePaths.recipeDetail(recipeId);
  if (cookingSessionStore.getState().session?.recipeId === recipeId) return CharConstants.empty;
  return `${RoutePaths.recipeCook(recipeId)}?step=${step}`;
};
