import type { NutritionGoals } from '@domain/diary/nutrition/nutrition-goals';

/** Goals worked out for one person, to be checked and saved by them. */
export interface SuggestedGoals {
  readonly goals: NutritionGoals;
  /** They asked to lose weight but weigh little for their height, so these goals keep it steady. */
  readonly keepsWeightInstead: boolean;
}
