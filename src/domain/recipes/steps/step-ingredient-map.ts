/** Which ingredients each step adds, with the lines its positions point into. */
export interface StepIngredientMap {
  readonly ingredients: readonly string[];
  readonly instructions: readonly string[];
  /** One list per instruction: 0-based positions in `ingredients`. */
  readonly byStep: readonly (readonly number[])[];
}
