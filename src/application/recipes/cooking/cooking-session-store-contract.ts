import type { CookingSession } from '@application/recipes/cooking/cooking-session';

export interface CookingSessionStore {
  /** Null while cooking mode is closed. */
  readonly session: CookingSession | null;
  /** Cooking mode opened, or moved to another step. */
  readonly show: (session: CookingSession) => void;
  /** A step taken outside cooking mode, on the lock screen. Ignored for a recipe that is not open. */
  readonly moveTo: (recipeId: string, stepIndex: number) => void;
  /** Cooking mode for this recipe closed. Another recipe's session stays. */
  readonly close: (recipeId: string) => void;
  /** The person signed out: the recipe may be private, so its steps leave the lock screen too. */
  readonly clear: () => void;
}
