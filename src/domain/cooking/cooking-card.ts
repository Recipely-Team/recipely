import type { CookingCardAccent } from '@domain/cooking/cooking-card-accent';
import type { CookingCardTimer } from '@domain/cooking/cooking-card-timer';
import type { CookingCardWords } from '@domain/cooking/cooking-card-words';

/** What the lock screen shows of the recipe being cooked. */
export interface CookingCard {
  readonly recipeId: string;
  readonly recipeName: string;
  /** Every step, so the card can move on by itself. Empty: only a timer is running. */
  readonly steps: readonly string[];
  readonly stepIndex: number;
  readonly timer: CookingCardTimer | null;
  /** What a tap opens; the card adds `?step=` to it while there are steps. */
  readonly link: string;
  readonly words: CookingCardWords;
  readonly accent: CookingCardAccent;
}
