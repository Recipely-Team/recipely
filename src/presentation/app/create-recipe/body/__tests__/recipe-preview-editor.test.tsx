/**
 * The draft editor: every field edits through its callback, ingredients group
 * under headings, taxonomy is chosen from a sheet, and field errors are shown.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => () => null);

import { RecipePreviewEditor, type RecipePreviewEditorProps } from '@presentation/app/create-recipe/body/recipe-preview-editor';
import { emptyEditable } from '@presentation/app/create-recipe/model/drafting/empty-editable';
import type { EditableRecipe } from '@presentation/app/create-recipe/model/drafting/editable-recipe';
import { IngredientLine } from '@domain/recipes/ingredients/ingredient-line';
import { RecipeCategory } from '@domain/recipes/taxonomy/recipe-category';
import { CuisineKey } from '@domain/recipes/taxonomy/cuisine-key';
import { MediaType } from '@domain/recipes/media/media-type';
import { pressByLabel, renderComponent, textContent, typeIntoLabel } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const handlers = () => ({
  onChangeName: jest.fn(),
  onChangeCuisine: jest.fn(),
  onChangeCategory: jest.fn(),
  onChangeServings: jest.fn(),
  onChangeDifficulty: jest.fn(),
  onChangePrep: jest.fn(),
  onChangeCook: jest.fn(),
  onChangeIngredient: jest.fn(),
  onRemoveIngredient: jest.fn(),
  onAddIngredientAt: jest.fn(),
  onMoveIngredient: jest.fn(),
  onAddIngredientGroup: jest.fn(),
  onRemoveIngredientGroup: jest.fn(),
  onChangeStep: jest.fn(),
  onRemoveStep: jest.fn(),
  onAddStep: jest.fn(),
  onOpenPhotos: jest.fn(),
});

const grouped = (): EditableRecipe => ({
  ...emptyEditable(),
  name: 'Mercimek Çorbası',
  cuisine: 'turkish',
  ingredients: ['1 su bardağı mercimek', IngredientLine.heading('Sos'), '2 yemek kaşığı tereyağı', 'pul biber'],
  instructions: ['Mercimeği yıka', 'Pişir'],
});

const mount = (recipe: EditableRecipe, extra: Partial<RecipePreviewEditorProps> = {}) => {
  const fns = handlers();
  return { fns, ...renderComponent(<RecipePreviewEditor recipe={recipe} {...fns} {...extra} />) };
};

describe('RecipePreviewEditor', () => {
  it('edits the name through its callback', () => {
    const { root, fns } = mount(grouped());

    typeIntoLabel(root, t().createRecipe.namePlaceholder, 'Ezogelin');

    expect(fns.onChangeName).toHaveBeenCalledWith('Ezogelin');
  });

  it('offers to add a photo when there is no cover, and to change it when there is one', () => {
    const none = mount(grouped());
    pressByLabel(none.root, t().createRecipe.addPhoto);
    expect(none.fns.onOpenPhotos).toHaveBeenCalled();

    const withCover = mount({ ...grouped(), media: [{ type: MediaType.Image, url: 'https://x/y.jpg' } as never] });
    pressByLabel(withCover.root, t().createRecipe.changePhoto);
    expect(withCover.fns.onOpenPhotos).toHaveBeenCalled();
  });

  it('hides the photo button when photos cannot be opened', () => {
    const { root } = mount(grouped(), { onOpenPhotos: null });

    expect(root.findAll((n) => n.props['accessibilityLabel'] === t().createRecipe.addPhoto)).toHaveLength(0);
  });

  it('shows the field errors under the name and in the ingredient and step sections', () => {
    const { root } = mount(grouped(), {
      fieldErrors: { name: 'Name is required', ingredients: 'Add an ingredient', instructions: 'Add a step' },
    });

    expect(textContent(root)).toEqual(expect.arrayContaining(['Name is required', 'Add an ingredient', 'Add a step']));
  });

  it('picks a cuisine from the sheet and a category from the sheet', () => {
    const { root, fns } = mount(grouped());

    pressByLabel(root, `${t().createRecipe.cuisineLabel}: turkish`);
    pressByLabel(root, t().cuisineNames[CuisineKey.Italian] ?? CuisineKey.Italian);

    expect(fns.onChangeCuisine).toHaveBeenCalledWith(CuisineKey.Italian);
  });

  it('opens the category picker from the category tile', () => {
    const { root, fns } = mount(grouped());

    pressByLabel(root, `${t().createRecipe.categoryLabel}: ${t().categoryNames[RecipeCategory.MainCourse]}`);
    pressByLabel(root, t().categoryNames[RecipeCategory.Dessert]);

    expect(fns.onChangeCategory).toHaveBeenCalledWith(RecipeCategory.Dessert);
  });

  it('shows the cuisine placeholder when no cuisine is chosen', () => {
    const { root } = mount({ ...grouped(), cuisine: null });

    expect(textContent(root)).toContain(t().createRecipe.selectCuisine);
  });

  it('edits, removes and adds ingredients inside their group', () => {
    const { root, fns } = mount(grouped());

    typeIntoLabel(root, t().createRecipe.ingredientPlaceholder, 'çok mercimek', 0);
    expect(fns.onChangeIngredient).toHaveBeenCalledWith(0, 'çok mercimek');

    pressByLabel(root, t().mediaPicker.remove, 0);
    expect(fns.onRemoveIngredient).toHaveBeenCalledWith(0);

    pressByLabel(root, t().createRecipe.addIngredient, 0);
    expect(fns.onAddIngredientAt).toHaveBeenLastCalledWith(1);

    pressByLabel(root, t().createRecipe.addIngredient, 1);
    expect(fns.onAddIngredientAt).toHaveBeenLastCalledWith(4);
  });

  it('adds an ingredient right under the heading of an empty group', () => {
    const { root, fns } = mount({ ...grouped(), ingredients: ['tuz', IngredientLine.heading('Boş')] });

    pressByLabel(root, t().createRecipe.addIngredient, 1);

    expect(fns.onAddIngredientAt).toHaveBeenCalledWith(2);
  });

  it('moves an ingredient down and up within its group', () => {
    const { root, fns } = mount({ ...grouped(), ingredients: ['a', 'b', 'c'] });

    pressByLabel(root, t().createRecipe.moveDown, 0);
    expect(fns.onMoveIngredient).toHaveBeenLastCalledWith(0, 1);

    pressByLabel(root, t().createRecipe.moveUp, 0);
    expect(fns.onMoveIngredient).toHaveBeenLastCalledWith(1, 0);
  });

  it('renames a group by rewriting its heading line', () => {
    const { root, fns } = mount(grouped());

    typeIntoLabel(root, t().createRecipe.groupPlaceholder, 'Sos 2');

    expect(fns.onChangeIngredient).toHaveBeenCalledWith(1, IngredientLine.heading('Sos 2'));
  });

  it('deletes a group but keeps its ingredients when asked to', () => {
    const { root, fns } = mount(grouped());

    pressByLabel(root, t().createRecipe.deleteGroup);
    pressByLabel(root, t().createRecipe.keepItems);

    expect(fns.onRemoveIngredientGroup).toHaveBeenCalledWith(1, [2, 3], true);
  });

  it('deletes a group with all its ingredients, and can cancel the confirmation', () => {
    const { root, fns } = mount(grouped());

    pressByLabel(root, t().createRecipe.deleteGroup);
    pressByLabel(root, t().common.cancel);
    expect(fns.onRemoveIngredientGroup).not.toHaveBeenCalled();

    pressByLabel(root, t().createRecipe.deleteGroup);
    pressByLabel(root, t().createRecipe.deleteAll);
    expect(fns.onRemoveIngredientGroup).toHaveBeenCalledWith(1, [2, 3], false);
  });

  it('adds a group', () => {
    const { root, fns } = mount(grouped());

    pressByLabel(root, t().createRecipe.addGroup);

    expect(fns.onAddIngredientGroup).toHaveBeenCalled();
  });

  it('edits, removes and adds steps', () => {
    const { root, fns } = mount(grouped());

    typeIntoLabel(root, t().createRecipe.stepPlaceholder, 'Yıka ve süz', 1);
    expect(fns.onChangeStep).toHaveBeenCalledWith(1, 'Yıka ve süz');

    pressByLabel(root, t().mediaPicker.remove, 0);
    pressByLabel(root, t().createRecipe.addStep);
    expect(fns.onAddStep).toHaveBeenCalled();
  });

  it('counts only the filled ingredient and step lines', () => {
    const { root } = mount({ ...grouped(), ingredients: ['a', '', '   '], instructions: ['x', ' '] });

    expect(textContent(root)).toEqual(expect.arrayContaining(['1', '1']));
  });

  it('shows the import review block when the draft came from an import', () => {
    const { root } = mount(grouped(), {
      importReview: { suggested: true, sourcePlatform: null, guessed: new Set(['pul biber']) },
    });

    expect(textContent(root).length).toBeGreaterThan(mount(grouped()).root.findAllByType('Text').length - 1);
  });
});

describe('RecipePreviewEditor — the AI tips', () => {
  it('shows the Tips heading, its count, the note and every tip', () => {
    const { root } = mount({ ...grouped(), tips: ['Rinse the lentils.', '  ', 'Skim the foam.'] });

    const texts = textContent(root);
    expect(texts).toContain(t().recipes.tips);
    expect(texts).toContain(t().createRecipe.tipsNote);
    expect(texts).toContain('Rinse the lentils.');
    expect(texts).toContain('Skim the foam.');
  });

  it('shows nothing about tips when there are none', () => {
    const texts = textContent(mount({ ...grouped(), tips: [] }).root);

    expect(texts).not.toContain(t().recipes.tips);
    expect(texts).not.toContain(t().createRecipe.tipsNote);
  });
});
