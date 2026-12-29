import { ValueConstants } from '@core/constants';
import type { StepIngredientMap } from '@domain/recipes/steps/step-ingredient-map';

/** Old position → new position; a line that is gone has none. */
const movedTo = (before: readonly string[], after: readonly string[]): Map<number, number> => {
  const targets = after.map((line) => line.trim());
  const taken = new Set<number>();
  const moved = new Map<number, number>();
  before.forEach((line, index) => {
    const target = targets.findIndex((text, at) => text === line.trim() && !taken.has(at));
    if (target < ValueConstants.zero) return;
    taken.add(target);
    moved.set(index, target);
  });
  // The same number of lines means nothing was added or removed: an unmatched line was reworded in place.
  if (before.length === after.length) {
    before.forEach((_, index) => {
      if (moved.has(index) || taken.has(index)) return;
      taken.add(index);
      moved.set(index, index);
    });
  }
  return moved;
};

/**
 * The step map after the cook has edited the lines it points into, or `null`
 * when nothing of it still holds.
 *
 * @remarks
 * - **A line is followed by its text**, wherever it moved; one reworded in place
 *   keeps its position. A line that cannot be followed is dropped from the map:
 *   no amount is better than another ingredient's amount.
 */
export const realignStepIngredients = (
  map: StepIngredientMap,
  ingredients: readonly string[],
  instructions: readonly string[],
): number[][] | null => {
  const lines = movedTo(map.ingredients, ingredients);
  const steps = movedTo(map.instructions, instructions);
  const next: number[][] = instructions.map(() => []);
  map.byStep.forEach((uses, step) => {
    const target = steps.get(step);
    if (target === undefined) return;
    next[target] = uses.flatMap((index) => lines.get(index) ?? []);
  });
  return next.some((uses) => uses.length > ValueConstants.zero) ? next : null;
};
