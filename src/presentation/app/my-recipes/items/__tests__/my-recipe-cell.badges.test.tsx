/**
 * Reported as: the phone My Recipes cards said "EASY" and "TURKISH" on a
 * Turkish screen. The phone card was handed the raw difficulty and cuisine
 * values; the wide web card already showed their translated names.
 */
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { MyRecipeCell } from '@presentation/app/my-recipes/items/my-recipe-cell';
import { recipeSummaryOf } from '@application/__fixtures__/recipe-summary-of';
import { RecipeCard } from '@presentation/base/widgets/cards/recipe-card';
import { t } from '@presentation/i18n';
import { createStore } from 'zustand/vanilla';
import type { ApplicationStores } from '@application/di/application-stores';

const stores = { taxonomyStore: createStore(() => ({ cuisines: [], categories: [] })) } as unknown as Partial<ApplicationStores>;

describe('MyRecipeCell — phone card badges', () => {
  it('shows the difficulty in the reader\'s language, not the raw value', () => {
    const { root } = renderComponent(
      <MyRecipeCell
        recipe={recipeSummaryOf('r1')}
        gridColumns={1}
        isExpanded={false}
        ownedByMe={false}
        onOpen={jest.fn()}
        onToggleSave={jest.fn()}
      />,
      stores,
    );

    const text = textContent(root);
    expect(text).toContain(t().recipes.difficultyEasy);
    expect(text).not.toContain('EASY');
  });
});

describe('MyRecipeCell — opening and ownership', () => {
  const cell = (over: Partial<React.ComponentProps<typeof MyRecipeCell>> = {}) => {
    const onOpen = jest.fn();
    const view = renderComponent(
      <MyRecipeCell recipe={recipeSummaryOf('r7')} gridColumns={1} isExpanded={false} ownedByMe={false} onOpen={onOpen} onToggleSave={jest.fn()} {...over} />,
      { ...stores, savedRecipesStore: createStore(() => ({ savedIds: new Set<string>() })), likesStore: createStore(() => ({ byRecipe: {}, seed: jest.fn() })) } as unknown as Partial<ApplicationStores>,
    );
    return { ...view, onOpen };
  };

  it('opens the recipe by id when its card is tapped', () => {
    const { root, onOpen } = cell();

    (root.findByType(RecipeCard).props['onPress'] as () => void)();

    expect(onOpen).toHaveBeenCalledWith('r7');
  });

  it('gives a recipe somebody else wrote no owner status and no photo-edit shortcut', () => {
    const { root } = cell({ ownedByMe: false });

    expect(root.findByType(RecipeCard).props['ownerStatus']).toBeUndefined();
    expect(root.findByType(RecipeCard).props['onEditPhotos']).toBeUndefined();
  });

  it('gives my own recipe its owner status, and its photo button opens the recipe', () => {
    const { root, onOpen } = cell({ ownedByMe: true });

    expect(root.findByType(RecipeCard).props['ownerStatus']).toBe(recipeSummaryOf('r7').ownerStatus);
    (root.findByType(RecipeCard).props['onEditPhotos'] as () => void)();
    expect(onOpen).toHaveBeenCalledWith('r7');
  });

  it('uses the wide list row, not the phone card, once the window is expanded', () => {
    const { root } = cell({ isExpanded: true });

    expect(root.findAll((n) => n.props['isExpanded'] === undefined && n.props['ownedByMe'] === false && n.props['onToggleSave'] !== undefined, { deep: false })).toHaveLength(1);
    expect(root.findAllByType(RecipeCard)).toHaveLength(0);
  });
});
