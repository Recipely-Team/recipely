/**
 * Reported as: the phone My Recipes cards said "EASY" and "TURKISH" on a
 * Turkish screen. The phone card was handed the raw difficulty and cuisine
 * values; the wide web card already showed their translated names.
 */
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { MyRecipeCell } from '@presentation/app/my-recipes/items/my-recipe-cell';
import { recipeSummaryOf } from '@application/__fixtures__/recipe-summary-of';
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
