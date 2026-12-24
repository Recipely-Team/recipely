/**
 * The phone filter sheet: sort, cuisines, categories, difficulty and time; the
 * clear action appears only when something is filtered.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

import { Difficulty } from '@domain/recipes/difficulty';
import { CuisineKey } from '@domain/recipes/taxonomy/cuisine-key';
import { RecipeCategory } from '@domain/recipes/taxonomy/recipe-category';
import { MobileFilterSheet, type MobileFilterSheetProps } from '@presentation/app/recipes/sheets/mobile-filter-sheet';
import { formatLabel } from '@presentation/app/recipes/model/format-label';
import { sortKeyLabels } from '@presentation/app/recipes/model/sorting/recipe-sort';
import { SortKey } from '@presentation/app/recipes/model/sorting/sort-key';
import { pressByLabel, renderComponent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const mount = (over: Partial<MobileFilterSheetProps> = {}) => {
  const fns = {
    onSelectSort: jest.fn(), onToggleCuisine: jest.fn(), onToggleCategory: jest.fn(), onToggleDifficulty: jest.fn(),
    onSetMaxTime: jest.fn(), onApply: jest.fn(), onReset: jest.fn(), onClose: jest.fn(),
  };
  const props: MobileFilterSheetProps = {
    visible: true,
    activeFilterCount: 0,
    pendingFilters: { cuisines: [], categories: [], difficulties: [], maxTime: 0 },
    pendingSort: SortKey.Newest,
    ...fns,
    ...over,
  };
  return { fns, ...renderComponent(<MobileFilterSheet {...props} />) };
};

const checked = (root: ReturnType<typeof mount>['root'], label: string): boolean =>
  (root.findAll((n) => n.props['accessibilityLabel'] === label && n.props['accessibilityRole'] === 'checkbox')[0]?.props['accessibilityState'] as { checked: boolean }).checked;

describe('MobileFilterSheet', () => {
  it('applies the pending filters from the footer button', () => {
    const { root, fns } = mount();

    pressByLabel(root, t().recipes.showResults);

    expect(fns.onApply).toHaveBeenCalled();
  });

  it('offers Clear only when a filter is active', () => {
    const none = mount();
    const some = mount({ activeFilterCount: 2 });

    expect(none.root.findAll((n) => n.props['accessibilityLabel'] === t().recipes.clearFilters || n.props['label'] === t().recipes.clearFilters)).toHaveLength(0);
    pressByLabel(some.root, t().recipes.clearFilters);
    expect(some.fns.onReset).toHaveBeenCalled();
  });

  it('toggles a cuisine, a category and a difficulty', () => {
    const { root, fns } = mount();

    pressByLabel(root, (t().cuisineNames as Record<string, string>)[CuisineKey.Italian] as string);
    pressByLabel(root, (t().categoryNames as Record<string, string>)[RecipeCategory.Dessert] as string);
    pressByLabel(root, formatLabel(Difficulty.Easy));

    expect(fns.onToggleCuisine).toHaveBeenCalledWith(CuisineKey.Italian);
    expect(fns.onToggleCategory).toHaveBeenCalledWith(RecipeCategory.Dessert);
    expect(fns.onToggleDifficulty).toHaveBeenCalledWith(Difficulty.Easy);
  });

  it('sets the maximum time and the sort', () => {
    const { root, fns } = mount();

    pressByLabel(root, `≤ 30 ${t().recipes.minutes}`);
    pressByLabel(root, t().recipes.any);
    pressByLabel(root, sortKeyLabels(t())[SortKey.Time]);

    expect(fns.onSetMaxTime).toHaveBeenNthCalledWith(1, 30);
    expect(fns.onSetMaxTime).toHaveBeenNthCalledWith(2, 0);
    expect(fns.onSelectSort).toHaveBeenCalledWith(SortKey.Time);
  });

  it('shows the pending choices as checked', () => {
    const { root } = mount({ pendingFilters: { cuisines: [CuisineKey.Italian], categories: [], difficulties: [Difficulty.Hard], maxTime: 30 } });

    expect(checked(root, (t().cuisineNames as Record<string, string>)[CuisineKey.Italian] as string)).toBe(true);
    expect(checked(root, formatLabel(Difficulty.Hard))).toBe(true);
    expect(checked(root, `≤ 30 ${t().recipes.minutes}`)).toBe(true);
    expect(checked(root, formatLabel(Difficulty.Easy))).toBe(false);
  });
});
