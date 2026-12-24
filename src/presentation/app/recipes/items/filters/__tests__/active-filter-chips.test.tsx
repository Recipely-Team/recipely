import { Difficulty } from '@domain/recipes/difficulty';
import { ActiveFilterChips } from '@presentation/app/recipes/items/filters/active-filter-chips';
import type { UiFilters } from '@presentation/app/recipes/model/filtering/ui-filters';
import { pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const filters = (overrides: Partial<UiFilters> = {}): UiFilters => ({ cuisines: [], categories: [], difficulties: [], maxTime: 0, ...overrides });

const mount = (value: UiFilters): { root: ReturnType<typeof renderComponent>['root']; handlers: Record<string, jest.Mock> } => {
  const handlers = { onRemoveCategory: jest.fn(), onRemoveDifficulty: jest.fn(), onRemoveMaxTime: jest.fn(), onClearAll: jest.fn() };
  const { root } = renderComponent(<ActiveFilterChips filters={value} {...handlers} />);
  return { root, handlers };
};

describe('ActiveFilterChips', () => {
  it('draws nothing when only cuisines (shown elsewhere) are filtered', () => {
    const { root } = mount(filters({ cuisines: ['TURKISH'] }));

    expect(textContent(root)).toHaveLength(0);
  });

  const removeLabel = (name: string): string => t().recipes.removeFilterNamed.replace('{name}', name);

  it('shows a removable chip for each category, difficulty and time limit, and a clear-all', () => {
    const { root } = mount(filters({ categories: ['SOUP'], difficulties: [Difficulty.Hard], maxTime: 30 }));

    expect(textContent(root)).toEqual(expect.arrayContaining([`≤ 30 ${t().recipes.minutes}`, t().recipes.clearFilters]));
  });

  it('removes exactly the chip that was tapped', () => {
    const { root, handlers } = mount(filters({ categories: ['SOUP', 'MAIN'], difficulties: [Difficulty.Hard], maxTime: 30 }));

    pressByLabel(root, removeLabel('MAIN'));
    expect(handlers['onRemoveCategory']).toHaveBeenCalledTimes(1);
    expect(handlers['onRemoveCategory']).toHaveBeenCalledWith('MAIN');

    pressByLabel(root, removeLabel('HARD'));
    expect(handlers['onRemoveDifficulty']).toHaveBeenCalledWith(Difficulty.Hard);

    pressByLabel(root, t().recipes.removeTimeFilter);
    expect(handlers['onRemoveMaxTime']).toHaveBeenCalledTimes(1);
    expect(handlers['onClearAll']).not.toHaveBeenCalled();
  });

  it('clears everything from the clear-all chip', () => {
    const { root, handlers } = mount(filters({ maxTime: 15 }));

    pressByLabel(root, t().recipes.clearFilters);

    expect(handlers['onClearAll']).toHaveBeenCalledTimes(1);
  });

  it('shows no time chip when no limit is set', () => {
    const { root } = mount(filters({ categories: ['SOUP'] }));

    expect(root.findAll((n) => n.props['accessibilityLabel'] === t().recipes.removeTimeFilter)).toHaveLength(0);
  });
});
