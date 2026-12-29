import { toRecipe } from '@infrastructure/recipes/recipe-mapper';
import { buildCreateRecipeFormData } from '@infrastructure/recipes/create/build-create-recipe-form-data';
import type { RecipeDto } from '@infrastructure/recipes/dtos/recipe-dto';
import type { DraftRecipeSnapshot } from '@domain/drafts/draft-recipe-snapshot';
import { buildCreateInput } from '@presentation/app/create-recipe/model/saving/build-recipe-input';
import { snapshotToEditable } from '@presentation/app/create-recipe/model/drafting/snapshot-to-editable';
import { editableToSnapshot } from '@presentation/app/create-recipe/model/drafting/editable-to-snapshot';
import { emptyEditable } from '@presentation/app/create-recipe/model/drafting/empty-editable';

jest.mock('@infrastructure/network/upload/append-file-part', () => ({
  appendFilePart: jest.fn(async () => undefined),
}));

/**
 * The AI writes 2–5 tips for every recipe it generates, and the draft kept them,
 * but no published recipe ever had any (owner, 2026-12-24: "I didn't see any
 * tips"). The editor dropped them, the publish never sent them, and the recipe
 * read from the API had nowhere to put them. Each hop is pinned here.
 */
const TIPS = ['Sütü sürekli karıştırın.', 'Fırını önceden ısıtın.'];

const generated: DraftRecipeSnapshot = {
  name: 'Fırında Sütlaç',
  cuisine: 'TURKISH',
  ingredients: ['1 litre süt'],
  instructions: ['Pişir.'],
  tips: TIPS,
};

describe('the AI tips of a recipe, from the draft to the published recipe', () => {
  it('opens a generated draft in the editor with its tips', () => {
    expect(snapshotToEditable(generated).tips).toEqual(TIPS);
  });

  it('autosaves the tips back into the draft', () => {
    expect(editableToSnapshot(snapshotToEditable(generated)).tips).toEqual(TIPS);
  });

  it('sends the tips, in the writing language, when the recipe is published', () => {
    expect(buildCreateInput(snapshotToEditable(generated), 'tr').tips).toEqual({ tr: TIPS });
  });

  it('puts the tips into the multipart form the server reads', async () => {
    const form = await buildCreateRecipeFormData(buildCreateInput(snapshotToEditable(generated), 'tr'));

    expect(JSON.parse(String(form.get('tips')))).toEqual({ tr: TIPS });
  });

  it('sends no tips field for a hand-written recipe that has none', async () => {
    const input = buildCreateInput({ ...emptyEditable(), name: 'Menemen', ingredients: ['yumurta'], instructions: ['pişir'] }, 'tr');
    const form = await buildCreateRecipeFormData(input);

    expect(input).not.toHaveProperty('tips');
    expect(form.get('tips')).toBeNull();
  });

  it('drops blank tip lines before sending', () => {
    expect(buildCreateInput({ ...snapshotToEditable(generated), tips: [' Karıştırın. ', '  '] }, 'tr').tips).toEqual({ tr: ['Karıştırın.'] });
  });

  it('reads the tips of a recipe from the API, and none from an older server', () => {
    const dto = {
      id: 'r1', name: 'Fırında Sütlaç', cuisine: 'TURKISH', category: 'DESSERT', difficulty: 'EASY',
      ingredients: ['1 litre süt'], instructions: ['Pişir.'], prepTimeMinutes: 15, cookTimeMinutes: 60, servings: 6,
      caloriesPerServing: 240, image: 'https://cdn.example.com/a.jpg', rating: 0, tags: [], mealType: [], ownerId: 'u1',
      createdAt: '2026-09-18T00:00:00.000Z', updatedAt: '2026-09-18T00:00:00.000Z', moderationStatus: 'approved',
    } as RecipeDto;
    const withTips = toRecipe({ ...dto, tips: TIPS });
    const older = toRecipe(dto);

    expect(withTips.ok && withTips.value.tips).toEqual(TIPS);
    expect(older.ok && older.value.tips).toEqual([]);
  });
});
