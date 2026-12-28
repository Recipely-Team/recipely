import { useEffect, useEffectEvent } from 'react';
import { cookingSessionStore } from '@application/recipes/cooking/cooking-session-store';
import { ValueConstants } from '@core/constants';

/**
 * Tells the rest of the app which recipe is being cooked and at which step, and follows a step
 * taken on the lock screen.
 *
 * @remarks
 * - **Mount, not focus**: the cook who looks something up on another screen is still cooking.
 * - **`onStepElsewhere` gets the step the card moved to**; the caller moves there and ticks what was left behind.
 */
export const useCookingSession = (
  recipeId: string,
  recipeName: string,
  steps: readonly string[],
  stepIndex: number,
  onStepElsewhere: (stepIndex: number) => void,
): void => {
  const follow = useEffectEvent((moved: number) => {
    if (moved !== stepIndex) onStepElsewhere(moved);
  });

  useEffect(() => {
    if (steps.length === ValueConstants.zero) return;
    cookingSessionStore.getState().show({ recipeId, recipeName, steps, stepIndex });
  }, [recipeId, recipeName, steps, stepIndex]);

  useEffect(() => {
    const unsubscribe = cookingSessionStore.subscribe(({ session }) => {
      if (session?.recipeId === recipeId) follow(session.stepIndex);
    });
    return () => {
      unsubscribe();
      cookingSessionStore.getState().close(recipeId);
    };
  }, [recipeId]);
};
