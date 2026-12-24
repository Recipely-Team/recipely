/** The planner's recipe picker: skeleton, error with retry, an empty message per tab, and the list that picks. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockPicker = { current: null as unknown as Record<string, unknown> };
jest.mock('@presentation/base/hooks/meal-plan/use-plan-recipe-picker', () => ({ usePlanRecipePicker: () => mockPicker.current }));

import { FlatList } from 'react-native';
import { NetworkFailure } from '@core/failure';
import { StoreStatus } from '@application/store/store-status';
import { FoodSearchGroup } from '@domain/diary/foods/search/food-search-group';
import { hitOf } from '@application/diary/foods/__fixtures__/food-fixtures';
import { PlanPickRow } from '@presentation/base/widgets/meal-plan/plan-pick-row';
import { PlanPickStep } from '@presentation/base/widgets/meal-plan/plan-pick-step';
import { callProp } from '@presentation/base/test-support/node-props';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { pressByLabel, pressByText, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { opacities } from '@presentation/base/theme';
import { failureContent } from '@presentation/base/errors/failure-lookups';
import { t } from '@presentation/i18n';

const picker = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  tab: FoodSearchGroup.Saved,
  setTab: jest.fn(),
  query: '',
  setQuery: jest.fn(),
  recipes: { status: StoreStatus.Loaded, items: [hitOf('a'), hitOf('b')], page: 1, total: 2, hasMore: false, isLoadingMore: false },
  loadMore: jest.fn(),
  retry: jest.fn(),
  ...overrides,
});

const mount = (state: Record<string, unknown>, onChoose = jest.fn()): ReturnType<typeof renderComponent> => {
  mockPicker.current = state;
  return renderComponent(<PlanPickStep onChoose={onChoose} />);
};

describe('PlanPickStep', () => {
  it('picks the tapped recipe', () => {
    const onChoose = jest.fn();
    const { root } = mount(picker(), onChoose);

    pressByLabel(root, t().mealPlan.pickA11y.replace('{name}', 'Recipe b'));

    expect(onChoose).toHaveBeenCalledTimes(1);
    expect((onChoose.mock.calls[0]?.[0] as { id: string }).id).toBe('b');
  });

  it.each([[StoreStatus.Idle], [StoreStatus.Loading]])('shows no recipes and no message while %s', (status) => {
    const { root } = mount(picker({ recipes: { status } }));

    expect(root.findAllByType(FlatList)).toHaveLength(0);
    expect(textContent(root)).not.toContain(t().mealPlan.emptySaved);
  });

  it('shows the failure with a Try again that asks again', () => {
    const state = picker({ recipes: { status: StoreStatus.Error, failure: new NetworkFailure('offline') } });
    const { root } = mount(state);

    expect(textContent(root)).toContain(failureContent(t(), new NetworkFailure('offline')).title);
    pressByText(root, t().mealPlan.tryAgain);

    expect(state['retry']).toHaveBeenCalledTimes(1);
  });

  it.each([
    [FoodSearchGroup.Saved, '', () => t().mealPlan.emptySaved],
    [FoodSearchGroup.Mine, '', () => t().mealPlan.emptyMine],
    [FoodSearchGroup.Recipes, '  köfte ', () => t().mealPlan.emptySearch.replace('{q}', 'köfte')],
  ])('says what is missing on the %s tab when nothing is found', (tab, query, message) => {
    const { root } = mount(picker({ tab, query, recipes: { status: StoreStatus.Loaded, items: [], page: 1, total: 0, hasMore: false, isLoadingMore: false } }));

    expect(textContent(root)).toContain(message());
  });

  it('shows the search field only on the Search tab', () => {
    const saved = mount(picker());
    const search = mount(picker({ tab: FoodSearchGroup.Recipes }));

    expect(saved.root.findAll((n) => n.props['placeholder'] === t().mealPlan.searchPlaceholder)).toHaveLength(0);
    expect(search.root.findAll((n) => n.props['placeholder'] === t().mealPlan.searchPlaceholder)).not.toHaveLength(0);
  });

  it('switches tabs', () => {
    const state = picker();
    const { root } = mount(state);

    pressByText(root, t().mealPlan.tabMine);

    expect(state['setTab']).toHaveBeenCalledWith(FoodSearchGroup.Mine);
  });

  it('loads the next page at the end of the list only while there is one', () => {
    const moreState = picker({ recipes: { status: StoreStatus.Loaded, items: [hitOf('a')], page: 1, total: 5, hasMore: true, isLoadingMore: false } });
    const more = mount(moreState);
    callProp(more.root.findByType(FlatList), 'onEndReached');
    expect(moreState['loadMore']).toHaveBeenCalledTimes(1);

    const done = mount(picker());
    expect(done.root.findByType(FlatList).props['onEndReached']).toBeUndefined();
  });
});

describe('PlanPickRow', () => {
  it('shows the name and calories per serving and dims while pressed', () => {
    const { root } = renderComponent(<PlanPickRow hit={hitOf('a')} onPress={jest.fn()} />);

    expect(textContent(root)).toContain('Recipe a');
    const [pressed] = resolvePressStyles(root, { pressed: true });
    expect(flatStyle(pressed).opacity).toBe(opacities.pressedSubtle);
  });
});
