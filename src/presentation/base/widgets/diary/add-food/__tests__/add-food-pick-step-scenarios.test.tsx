/**
 * The pick step's failure, empty and navigation scenarios: a search that fails
 * or finds nothing, the Recent tab's faces, the meal-description entry, and how
 * typing moves the user between tabs.
 */
import { inputValueOf } from '@presentation/base/test-support/input-value-of';
import { useState } from 'react';
import { act } from 'react-test-renderer';
import { fail, ok } from '@shared-kernel/core';
import { NetworkFailure } from '@core/failure';
import { configureFoodSearchStore } from '@application/diary/foods/food-search-store';
import { SearchFoodsUseCase } from '@application/diary/foods/search/search-foods-use-case';
import { SearchRecipeGroupUseCase } from '@application/diary/foods/search/search-recipe-group-use-case';
import { SearchProductsUseCase } from '@application/diary/foods/search/search-products-use-case';
import { configureFoodCatalogStore } from '@application/diary/foods/food-catalog-store';
import { ListFoodCategoriesUseCase } from '@application/diary/foods/browse/list-food-categories-use-case';
import { ListFoodProductsUseCase } from '@application/diary/foods/browse/list-food-products-use-case';
import { ListRecentFoodPageUseCase } from '@application/diary/foods/browse/list-recent-food-page-use-case';
import { LoadFoodDetailUseCase } from '@application/diary/foods/detail/load-food-detail-use-case';
import { fakeFoodCatalogRepository, pageOf } from '@application/diary/foods/__fixtures__/food-fixtures';
import type { ApplicationStores } from '@application/di/application-stores';
import { LoggableFood } from '@domain/diary/entry/loggable-food';
import { MealSlot } from '@domain/diary/meal-slot';
import { RecentFoodKind } from '@domain/diary/foods/search/recent-food-kind';
import { nutrientsOf } from '@domain/diary/__fixtures__/nutrients-of';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { AddFoodPickStep } from '@presentation/base/widgets/diary/add-food/pick/add-food-pick-step';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { pressByLabel, pressByText, renderComponent, resolvePressStyles, textContent, typeIntoLabel } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const emptySearch = { query: 'x', saved: pageOf([]), mine: pageOf([]), products: pageOf([]), recipes: pageOf([]) };
const menemen = LoggableFood.of({ name: 'Menemen', perServing: nutrientsOf({ calories: 300 }), recipeId: 'r1', imageUrl: null });
const recentMenemen = { kind: RecentFoodKind.Food, key: 'r1:Menemen', food: menemen } as const;

interface SetupOptions {
  initialQuery?: string;
  initialMealText?: string | null;
  wide?: boolean;
  parseMeal?: { execute: jest.Mock };
}

const setup = async (options: SetupOptions = {}, configure: (repo: ReturnType<typeof fakeFoodCatalogRepository>) => void = () => undefined) => {
  const repo = fakeFoodCatalogRepository();
  repo.search.mockResolvedValue(ok(emptySearch));
  configure(repo);
  const foodSearchStore = configureFoodSearchStore({
    searchFoods: new SearchFoodsUseCase(repo),
    searchRecipeGroup: new SearchRecipeGroupUseCase(repo),
    searchProducts: new SearchProductsUseCase(repo),
  });
  const foodCatalogStore = configureFoodCatalogStore({
    listCategories: new ListFoodCategoriesUseCase(repo),
    listProducts: new ListFoodProductsUseCase(repo),
    listRecent: new ListRecentFoodPageUseCase(repo),
    loadDetail: new LoadFoodDetailUseCase(repo),
  });
  const handlers = { onChoose: jest.fn(), onChooseProduct: jest.fn(), onChooseRecent: jest.fn(), onQuickAdd: jest.fn(), onLogMeal: jest.fn() };
  const step = (
    <AddFoodPickStep
      initialQuery={options.initialQuery ?? ''}
      initialMealText={options.initialMealText ?? null}
      initialMealPhoto={null}
      date={CalendarDate.of(2027, 1, 1)}
      meal={MealSlot.Lunch}
      isSubmitting={false}
      {...handlers}
    />
  );
  const view = renderComponent(options.wide === true ? inLayout(step) : step, { foodSearchStore, foodCatalogStore, parseMeal: options.parseMeal } as unknown as Partial<ApplicationStores>);
  await act(async () => undefined);
  return { repo, view, handlers };
};

const openTab = async (root: ReturnType<typeof renderComponent>['root'], label: string): Promise<void> => {
  await act(async () => pressByText(root, label));
};

const autoFocusOf = (root: ReturnType<typeof renderComponent>['root']): unknown =>
  root.findAll((node) => node.props['accessibilityLabel'] === t().diary.searchPlaceholder && 'autoFocus' in node.props)[0]?.props['autoFocus'];

describe('AddFoodPickStep search faces', () => {
  it('says the search failed and searches again from the button', async () => {
    const { repo, view } = await setup({ initialQuery: 'tomato' }, (fake) => fake.search.mockResolvedValue(fail(new NetworkFailure('offline'))));
    expect(textContent(view.root)).toContain(t().diary.loadFailed);

    repo.search.mockResolvedValue(ok(emptySearch));
    await act(async () => pressByText(view.root, t().diary.tryAgain));

    expect(repo.search).toHaveBeenCalledTimes(2);
  });

  it('says nothing matched and carries the query into Quick add', async () => {
    const { view } = await setup({ initialQuery: 'şakşuka' });
    expect(textContent(view.root)).toContain(t().diary.noResultsFor.replace('{q}', 'şakşuka'));

    await act(async () => pressByText(view.root, t().diary.tabQuickAdd));

    expect(inputValueOf(view.root, t().diary.quickName)).toBe('şakşuka');
  });

  it('says there are no recipes on the Recipes tab when the feed is empty', async () => {
    const { view } = await setup();

    expect(textContent(view.root)).toContain(t().diary.recipesEmpty);
  });

  it('follows a new initial query handed down by the sheet', async () => {
    const { repo, view } = await setup({ initialQuery: 'pilav' });
    expect(inputValueOf(view.root, t().diary.searchPlaceholder)).toBe('pilav');
    expect(repo.search).toHaveBeenCalledWith('pilav', 8);
  });
});

describe('AddFoodPickStep tabs', () => {
  it('lists what was logged before on the Recent tab and hands a tapped row back', async () => {
    const { view, handlers } = await setup({}, (repo) => repo.listRecent.mockResolvedValue(ok(pageOf([recentMenemen]))));

    await openTab(view.root, t().diary.tabRecent);
    await act(async () => pressByText(view.root, 'Menemen'));

    expect(handlers.onChooseRecent).toHaveBeenCalledWith(recentMenemen);
  });

  it('says nothing was logged yet when the Recent tab is empty', async () => {
    const { view } = await setup();

    await openTab(view.root, t().diary.tabRecent);

    expect(textContent(view.root)).toContain(t().diary.recentEmpty);
  });

  it('retries the Recent tab after a failed load', async () => {
    const { view, repo } = await setup({}, (fake) => fake.listRecent.mockResolvedValue(fail(new NetworkFailure('offline'))));
    await openTab(view.root, t().diary.tabRecent);
    expect(textContent(view.root)).toContain(t().diary.loadFailed);

    repo.listRecent.mockResolvedValue(ok(pageOf([recentMenemen])));
    await act(async () => pressByText(view.root, t().diary.tryAgain));

    expect(textContent(view.root)).toContain('Menemen');
  });

  it('opens the meal description from its entry and goes back to Recipes', async () => {
    const { view } = await setup();

    await act(async () => pressByLabel(view.root, t().diary.mealLogEntry));
    expect(view.root.findAll((node) => node.props['accessibilityLabel'] === t().diary.mealLogLabel).length).toBeGreaterThan(0);

    await act(async () => pressByLabel(view.root, t().common.back));
    expect(view.root.findAll((node) => node.props['accessibilityLabel'] === t().diary.mealLogLabel)).toHaveLength(0);
  });

  it('starts reading a meal the assistant described, and shows that it is reading', async () => {
    const parseMeal = { execute: jest.fn().mockReturnValue(new Promise(() => undefined)) };
    const { view } = await setup({ initialMealText: 'iki yumurta', parseMeal });

    expect(parseMeal.execute).toHaveBeenCalledWith(expect.objectContaining({ text: 'iki yumurta' }));
    expect(textContent(view.root)).toContain(t().diary.mealLogParsing);
  });

  it('leaves Quick add for the Recipes tab as soon as a search is typed', async () => {
    const { view } = await setup();
    await openTab(view.root, t().diary.tabQuickAdd);

    await act(async () => typeIntoLabel(view.root, t().diary.searchPlaceholder, 'ayran'));

    expect(view.root.findAll((node) => node.props['accessibilityLabel'] === t().diary.quickName)).toHaveLength(0);
  });

  it('stays on Quick add while the search box only holds spaces', async () => {
    const { view } = await setup();
    await openTab(view.root, t().diary.tabQuickAdd);

    await act(async () => typeIntoLabel(view.root, t().diary.searchPlaceholder, '   '));

    expect(view.root.findAll((node) => node.props['accessibilityLabel'] === t().diary.quickName).length).toBeGreaterThan(0);
  });

  it('leaves the meal description for the Recipes tab as soon as a search is typed', async () => {
    const { view } = await setup();
    await act(async () => pressByLabel(view.root, t().diary.mealLogEntry));

    await act(async () => typeIntoLabel(view.root, t().diary.searchPlaceholder, 'ayran'));

    expect(view.root.findAll((node) => node.props['accessibilityLabel'] === t().diary.mealLogLabel)).toHaveLength(0);
  });

  it('clears the search box from its clear button', async () => {
    const { view } = await setup({ initialQuery: 'tomato' });

    pressByLabel(view.root, t().common.clear);

    expect(inputValueOf(view.root, t().diary.searchPlaceholder)).toBe('');
  });

  it('focuses the search box on open only on the wide web shell', async () => {
    const phone = await setup();
    expect(autoFocusOf(phone.view.root)).toBe(false);

    const wide = await setup({ wide: true });
    expect(autoFocusOf(wide.view.root)).toBe(true);
  });
});

/** The sheet re-renders the step with a new request while it is open (the assistant fills a query, then a meal). */
describe('AddFoodPickStep when the sheet hands it a new request', () => {
  let hand: (request: { query: string; mealText: string | null }) => void = () => undefined;

  const Host = (): React.JSX.Element => {
    const [request, setRequest] = useState<{ query: string; mealText: string | null }>({ query: '', mealText: null });
    hand = setRequest;
    return (
      <AddFoodPickStep
        initialQuery={request.query}
        initialMealText={request.mealText}
        initialMealPhoto={null}
        date={CalendarDate.of(2027, 1, 1)}
        meal={MealSlot.Lunch}
        isSubmitting={false}
        onChoose={jest.fn()}
        onChooseProduct={jest.fn()}
        onChooseRecent={jest.fn()}
        onQuickAdd={jest.fn()}
        onLogMeal={jest.fn()}
      />
    );
  };

  const mountHost = async () => {
    const repo = fakeFoodCatalogRepository();
    const foodSearchStore = configureFoodSearchStore({
      searchFoods: new SearchFoodsUseCase(repo),
      searchRecipeGroup: new SearchRecipeGroupUseCase(repo),
      searchProducts: new SearchProductsUseCase(repo),
    });
    const foodCatalogStore = configureFoodCatalogStore({
      listCategories: new ListFoodCategoriesUseCase(repo),
      listProducts: new ListFoodProductsUseCase(repo),
      listRecent: new ListRecentFoodPageUseCase(repo),
      loadDetail: new LoadFoodDetailUseCase(repo),
    });
    const parseMeal = { execute: jest.fn().mockReturnValue(new Promise(() => undefined)) };
    const view = renderComponent(<Host />, { foodSearchStore, foodCatalogStore, parseMeal } as unknown as Partial<ApplicationStores>);
    await act(async () => undefined);
    return { view, parseMeal };
  };

  it('fills the search box with a query that arrives after opening', async () => {
    const { view } = await mountHost();

    await act(async () => hand({ query: 'pilav', mealText: null }));

    expect(inputValueOf(view.root, t().diary.searchPlaceholder)).toBe('pilav');
  });

  it('switches to the meal description when text for it arrives after opening', async () => {
    const { view, parseMeal } = await mountHost();

    await act(async () => hand({ query: '', mealText: 'iki yumurta' }));

    expect(parseMeal.execute).toHaveBeenCalledWith(expect.objectContaining({ text: 'iki yumurta' }));
    expect(textContent(view.root)).toContain(t().diary.mealLogParsing);
  });

  it('stays on the meal description when the sheet later clears the meal text', async () => {
    const { view } = await mountHost();
    await act(async () => hand({ query: '', mealText: 'iki yumurta' }));

    await act(async () => hand({ query: '', mealText: null }));

    expect(textContent(view.root)).toContain(t().diary.mealLogParsing);
  });
});

describe('AddFoodPickStep row press feedback', () => {
  it('dims a food row while it is pressed', async () => {
    const { view } = await setup({}, (repo) => repo.listRecent.mockResolvedValue(ok(pageOf([recentMenemen]))));
    await openTab(view.root, t().diary.tabRecent);

    const opacityOf = (pressed: boolean): unknown[] =>
      resolvePressStyles(view.root, { pressed })
        .flat(3)
        .filter((entry): entry is { opacity: number } => typeof entry === 'object' && entry !== null && 'opacity' in entry)
        .map((entry) => entry.opacity);
    expect(opacityOf(true)).not.toEqual(opacityOf(false));
  });
});
