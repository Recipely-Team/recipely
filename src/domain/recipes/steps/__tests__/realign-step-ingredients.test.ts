import { realignStepIngredients } from '@domain/recipes/steps/realign-step-ingredients';

const MAP = { ingredients: ['flour', 'eggs', 'salt'], instructions: ['Sift.', 'Beat.'], byStep: [[0, 2], [1]] };

/** The editor changes the lines the map points into; a map left as it was would show another ingredient's amount. */
describe('realignStepIngredients', () => {
  it('follows lines that moved', () => {
    expect(realignStepIngredients(MAP, ['eggs', 'salt', 'flour'], ['Beat.', 'Sift.'])).toEqual([[0], [2, 1]]);
  });

  it('drops a removed ingredient and a removed step', () => {
    expect(realignStepIngredients(MAP, ['flour', 'eggs'], ['Sift.', 'Beat.'])).toEqual([[0], [1]]);
    expect(realignStepIngredients(MAP, MAP.ingredients, ['Beat.'])).toEqual([[1]]);
  });

  it('keeps an ingredient whose amount was corrected in place', () => {
    expect(realignStepIngredients(MAP, ['300 g flour', 'eggs', 'salt'], MAP.instructions)).toEqual([[0, 2], [1]]);
  });

  it('gives a new step nothing', () => {
    expect(realignStepIngredients(MAP, MAP.ingredients, ['Preheat.', 'Sift.', 'Beat.'])).toEqual([[], [0, 2], [1]]);
  });

  it('answers null when nothing of it still holds', () => {
    expect(realignStepIngredients(MAP, ['rice'], ['Boil.', 'Serve.', 'Eat.'])).toBeNull();
  });
});
