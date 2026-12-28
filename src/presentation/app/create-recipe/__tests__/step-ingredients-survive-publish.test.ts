import { recipeEntityOf } from '@application/__fixtures__/recipe-entity-of';
import { buildCreateRecipeFormData } from '@infrastructure/recipes/create/build-create-recipe-form-data';
import type { DraftRecipeSnapshot } from '@domain/drafts/draft-recipe-snapshot';
import { buildCreateInput } from '@presentation/app/create-recipe/model/saving/build-recipe-input';
import { buildEditInput } from '@presentation/app/create-recipe/model/saving/build-edit-input';
import { snapshotToEditable } from '@presentation/app/create-recipe/model/drafting/snapshot-to-editable';
import { editableToSnapshot } from '@presentation/app/create-recipe/model/drafting/editable-to-snapshot';
import { recipeToEditable } from '@presentation/app/create-recipe/model/drafting/recipe-to-editable';

jest.mock('@infrastructure/network/upload/append-file-part', () => ({ appendFilePart: jest.fn(async () => undefined) }));

const MAP = [[0], [1]];
const generated: DraftRecipeSnapshot = {
  name: 'Omlet',
  cuisine: 'TURKISH',
  ingredients: ['2 yumurta', 'tuz'],
  instructions: ['Çırp.', 'Serp.'],
  stepIngredients: MAP,
};

/** The tips were lost between draft and recipe once (#748); the step map takes the same road. */
describe('which ingredients each step adds, from the draft to the published recipe', () => {
  it('is autosaved back into the draft', () => {
    expect(editableToSnapshot(snapshotToEditable(generated)).stepIngredients).toEqual(MAP);
  });

  it('is sent when the recipe is published, in step with the lines that are left', async () => {
    const edited = { ...snapshotToEditable(generated), ingredients: ['', 'tuz', '2 yumurta'] };
    const input = buildCreateInput(edited, 'tr');

    expect(input.stepIngredients).toEqual([[1], [0]]);
    expect(JSON.parse(String((await buildCreateRecipeFormData(input)).get('stepIngredients')))).toEqual([[1], [0]]);
  });

  it('is sent with an edit, which would otherwise drop it on the server', () => {
    const recipe = recipeEntityOf({ stepIngredients: [[1], [0]] });

    expect(buildEditInput(recipeToEditable(recipe, []), 'tr').stepIngredients).toEqual([[1], [0]]);
  });

  it('is absent for a hand-written recipe', () => {
    const { stepIngredients: _none, ...handWritten } = generated;

    expect(buildCreateInput(snapshotToEditable(handWritten), 'tr')).not.toHaveProperty('stepIngredients');
    expect(recipeToEditable(recipeEntityOf(), []).stepMap).toBeNull();
  });
});
