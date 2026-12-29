/** The ingredient and step checklists on the detail page: group headings, ticking, and the owner's delete in its phone and web forms. */
import { recipeEntityOf } from '@application/__fixtures__/recipe-entity-of';
import { RecipeSteps, type RecipeStepsProps } from '@presentation/app/recipes/[recipeId]/body/recipe-steps';
import { portionScalingFixture } from '@presentation/app/recipes/[recipeId]/model/portions/__fixtures__/portion-scaling-fixture';
import { pressByLabel, pressByText, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

jest.mock('@presentation/app/recipes/[recipeId]/items/shopping/add-to-shopping-button', () => ({ AddToShoppingButton: (): null => null }));
jest.mock('@presentation/app/recipes/[recipeId]/items/steps/unit-system-toggle', () => ({ UnitSystemToggle: (): null => null }));

const mount = (overrides: Partial<RecipeStepsProps> = {}, tips: string[] = []) => {
  const fns = { onToggleIngredient: jest.fn(), onToggleStep: jest.fn(), onDelete: jest.fn() };
  const recipe = recipeEntityOf({ instructions: ['Chop the onion', 'Fry it'], tips });
  const view = renderComponent(
    <RecipeSteps
      recipe={recipe}
      recipeId={recipe.id}
      isOwner={false}
      isExpanded={false}
      checkedIngredients={[]}
      portions={portionScalingFixture({ ingredients: ['# Sauce', '2 tomatoes', '1 onion'] })}
      completedSteps={[]}
      {...fns}
      {...overrides}
    />,
  );
  return { ...view, fns };
};

describe('RecipeSteps', () => {
  it('lists every ingredient and step, with a heading for a group of ingredients', () => {
    const { root } = mount();

    expect(textContent(root).join('|')).toContain('Sauce');
    expect(textContent(root).join('|')).toContain('Chop the onion');
    expect(textContent(root).join('|')).toContain('Fry it');
  });

  it('ticks an ingredient or a step by its position', () => {
    const { root, fns } = mount();

    const boxes = root.findAll((n) => n.props['accessibilityRole'] === 'checkbox' && typeof n.props['onPress'] === 'function');
    pressByText(root, 'tomatoes');
    (boxes[boxes.length - 1]?.props['onPress'] as () => void)();

    expect(fns.onToggleIngredient).toHaveBeenCalledWith(1);
    expect(fns.onToggleStep).toHaveBeenCalledWith(1);
  });

  it('shows a ticked step as done', () => {
    const { root } = mount({ completedSteps: [true, false] });

    expect(root.findAll((n) => n.props['name'] === 'checkmark').length).toBeGreaterThan(0);
  });

  it('offers delete only to the owner', () => {
    expect(mount().root.findAll((n) => n.props['accessibilityLabel'] === t().myRecipes.deleteRecipe)).toHaveLength(0);
  });

  it.each([[false], [true]])('lets the owner delete (wide=%s), dimmed while pressed', (isExpanded) => {
    const { root, fns } = mount({ isOwner: true, isExpanded });

    pressByLabel(root, t().myRecipes.deleteRecipe);

    expect(fns.onDelete).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(resolvePressStyles(root, { pressed: true }))).not.toBe(JSON.stringify(resolvePressStyles(root, { pressed: false })));
  });

  it('shows the Tips heading with its count and the tips after the steps', () => {
    const { root } = mount({}, ['Salt early.', '   ', 'Rest it.']);

    const texts = textContent(root);
    // SectionHeader upper-cases its label.
    const heading = texts.indexOf(t().recipes.tips.toUpperCase());
    expect(heading).toBeGreaterThan(texts.indexOf('Fry it'));
    expect(texts[heading + 1]).toBe('2');
    expect(texts.indexOf('Salt early.')).toBeGreaterThan(texts.indexOf('Fry it'));
  });

  it('shows no Tips section for a recipe without tips', () => {
    expect(textContent(mount().root)).not.toContain(t().recipes.tips.toUpperCase());
    expect(textContent(mount({}, ['  ']).root)).not.toContain(t().recipes.tips.toUpperCase());
  });
});
