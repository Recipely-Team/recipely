/** The recipe open in cooking mode and the step its cook is on. */
export interface CookingSession {
  readonly recipeId: string;
  readonly recipeName: string;
  readonly steps: readonly string[];
  readonly stepIndex: number;
}
