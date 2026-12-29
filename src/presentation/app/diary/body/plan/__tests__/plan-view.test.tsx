/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { back: jest.fn(), replace: jest.fn(), canGoBack: () => true, push: jest.fn(), setParams: jest.fn() };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => ({}),
  usePathname: () => '/diary',
}));

import { act } from 'react-test-renderer';
import { Text } from 'react-native';
import { NetworkFailure } from '@core/failure';
import { ok } from '@core/result/result-helpers';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import type { MealPlanRepositoryInterface } from '@domain/meal-plan/meal-plan-repository-interface';
import type { FoodCatalogRepositoryInterface } from '@domain/diary/foods/food-catalog-repository-interface';
import { MealPlanWeek } from '@domain/meal-plan/week/meal-plan-week';
import { mealPlanEntryOf } from '@domain/meal-plan/__fixtures__/meal-plan-entry-of';
import type { ApplicationStores } from '@application/di/application-stores';
import { configureMealPlanStore } from '@application/meal-plan/meal-plan-store';
import { LoadMealPlanWeekUseCase } from '@application/meal-plan/read/load-meal-plan-week-use-case';
import { BuildPlanShoppingListUseCase } from '@application/meal-plan/read/build-plan-shopping-list-use-case';
import { AddMealPlanEntryUseCase } from '@application/meal-plan/write/add-meal-plan-entry-use-case';
import { UpdateMealPlanEntryUseCase } from '@application/meal-plan/write/update-meal-plan-entry-use-case';
import { RemoveMealPlanEntryUseCase } from '@application/meal-plan/write/remove-meal-plan-entry-use-case';
import { SetMealEatenUseCase } from '@application/meal-plan/write/set-meal-eaten-use-case';
import { ClearMealPlanWeekUseCase } from '@application/meal-plan/write/clear-meal-plan-week-use-case';
import { CopyPreviousWeekUseCase } from '@application/meal-plan/write/copy-previous-week-use-case';
import { RestoreMealPlanEntriesUseCase } from '@application/meal-plan/write/restore-meal-plan-entries-use-case';
import { SearchRecipeGroupUseCase } from '@application/diary/foods/search/search-recipe-group-use-case';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { PlanView, type PlanViewProps } from '@presentation/app/diary/body/plan/plan-view';
import { PlanViewKind } from '@presentation/app/diary/model/plan/plan-view-kind';
import { t } from '@presentation/i18n';
import { PlanDayStrip } from '@presentation/app/diary/body/plan/plan-day-strip';
import { PlanWeekGrid } from '@presentation/app/diary/body/plan/plan-week-grid';
import { PlanSkeleton } from '@presentation/app/diary/body/plan/plan-skeleton';
import { PlanShopBar } from '@presentation/app/diary/body/plan/plan-shop-bar';
import { PlanEmptyWeek } from '@presentation/app/diary/body/plan/plan-empty-week';
import { PlanWeekBar } from '@presentation/app/diary/body/plan/plan-week-bar';
import { PlanMyWeekButton } from '@presentation/app/diary/body/plan/plan-my-week-button';
import { AddToPlanSheet } from '@presentation/base/widgets/meal-plan/add-to-plan-sheet';
import { PlanDaySection } from '@presentation/app/diary/body/plan/plan-day-section';
import { MealActionsSheet } from '@presentation/app/diary/sheets/plan/meal-actions-sheet';
import { MoveMealSheet } from '@presentation/app/diary/sheets/plan/move-meal-sheet';
import { WeekMenuSheet } from '@presentation/app/diary/sheets/plan/week-menu-sheet';
import { PlanShoppingSheet } from '@presentation/app/diary/sheets/plan/plan-shopping-sheet';
import { ConfirmSheet } from '@presentation/base/widgets/sheets/confirm-sheet';
import { SuggestMealPlanWeekUseCase } from '@application/meal-plan/read/suggest-meal-plan-week-use-case';

const day = (raw: string): CalendarDate => {
  const parsed = CalendarDate.create(raw);
  if (!parsed.ok) throw new Error(raw);
  return parsed.value;
};

const repo: MealPlanRepositoryInterface = {
  list: jest.fn(async () => ok([])),
  ingredients: jest.fn(async () => ok([])),
  add: jest.fn(async () => ok(mealPlanEntryOf())),
  update: jest.fn(async () => ok(mealPlanEntryOf({ servings: 2.5 }))),
  remove: jest.fn(async () => ok(undefined)),
  setEaten: jest.fn(async () => ok(mealPlanEntryOf({ eaten: true }))),
  clear: jest.fn(async () => ok(undefined)),
  copyWeek: jest.fn(async () => ok({ copied: 0, skipped: 0 })),
  suggestWeek: jest.fn(),
};

const stores = (): Partial<ApplicationStores> =>
  ({
    mealPlanStore: configureMealPlanStore({
      isEnabled: async () => true,
      loadWeek: new LoadMealPlanWeekUseCase(repo),
      add: new AddMealPlanEntryUseCase(repo),
      update: new UpdateMealPlanEntryUseCase(repo),
      remove: new RemoveMealPlanEntryUseCase(repo),
      setEaten: new SetMealEatenUseCase(repo),
      clearWeek: new ClearMealPlanWeekUseCase(repo),
      copyPreviousWeek: new CopyPreviousWeekUseCase(repo),
      restore: new RestoreMealPlanEntriesUseCase(repo),
      shoppingList: new BuildPlanShoppingListUseCase(repo),
      searchRecipes: new SearchRecipeGroupUseCase({ searchRecipes: async () => ok({ items: [], total: 0, page: 1, hasMore: false }) } as unknown as FoodCatalogRepositoryInterface),
      suggestWeek: new SuggestMealPlanWeekUseCase(repo),
    }),
  }) as unknown as Partial<ApplicationStores>;

const monday = day('2026-10-12');
const props = (view: PlanViewProps['view'], over: Partial<PlanViewProps> = {}): PlanViewProps => ({
  view,
  weekStart: monday,
  today: monday,
  selected: monday,
  isCurrentWeek: true,
  goal: 2000,
  wide: false,
  onSelect: jest.fn(),
  onPage: jest.fn(),
  onThisWeek: jest.fn(),
  onRetry: jest.fn(),
  header: null,
  isRefreshing: false,
  onRefresh: jest.fn(),
  contentStyle: {},
  ...over,
});

const texts = (root: ReturnType<typeof renderComponent>['root']): string[] =>
  root.findAllByType(Text).map((node) => [node.props['children']].flat().filter((part) => typeof part === 'string').join(''));

describe('PlanView', () => {
  const strings = t().mealPlan;
  beforeEach(() => jest.clearAllMocks());

  it('asks a guest to sign in and shows no week', () => {
    const { root } = renderComponent(<PlanView {...props({ kind: PlanViewKind.SignedOut })} />, stores());
    expect(texts(root)).toContain(strings.signedOutTitle);
    expect(texts(root)).not.toContain(strings.shopCta);
  });

  it('offers a retry when the week failed to load', () => {
    const onRetry = jest.fn();
    const { root } = renderComponent(<PlanView {...props({ kind: PlanViewKind.Error, failure: new NetworkFailure('offline') }, { onRetry })} />, stores());
    act(() => (root.find((node) => node.props['label'] === strings.tryAgain).props as { onPress: () => void }).onPress());
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('shows the empty-week card, without the shopping button', () => {
    const { root } = renderComponent(<PlanView {...props({ kind: PlanViewKind.Week, week: MealPlanWeek.of(monday, []) })} />, stores());
    expect(texts(root)).toContain(strings.emptyTitle);
    expect(texts(root)).not.toContain(strings.shopCta);
  });

  it('lists the selected day\'s meals with the shopping button, and steps servings through the store', async () => {
    const week = MealPlanWeek.of(monday, [mealPlanEntryOf({ date: '2026-10-12' })]);
    const s = stores();
    await (s.mealPlanStore as ApplicationStores['mealPlanStore']).getState().load(monday);
    const { root } = renderComponent(<PlanView {...props({ kind: PlanViewKind.Week, week })} />, s);
    expect(texts(root)).toContain('Mercimek çorbası');
    expect(root.findAll((node) => node.props['label'] === strings.shopCta).length).toBeGreaterThan(0);
    const more = root.findAll((node) => node.props['accessibilityLabel'] === strings.increaseServings)[0];
    await act(async () => (more?.props as { onPress: () => void }).onPress());
    expect(repo.update).toHaveBeenCalledTimes(1);
  });

  // "Plan my week": nothing is written until Add, a swap changes what is added,
  // and a meal no saved recipe fits says so instead of repeating one.
  it('drafts the week, swaps a meal and adds only what is shown', async () => {
    const tuesday = day('2026-10-13');
    const recipe = (id: string, name: string) => ({ id, name, imageUrl: null, caloriesPerServing: 400, servings: 2, totalTimeMinutes: 30 });
    (repo.suggestWeek as jest.Mock).mockResolvedValue(
      ok({
        weekStart: monday,
        poolSize: 2,
        slots: [
          { date: monday, meal: 'dinner', pick: recipe('r-pick', 'Menemen'), alternative: recipe('r-alt', 'Kısır') },
          { date: tuesday, meal: 'dinner', pick: null, alternative: null },
        ],
      }),
    );
    const plan = strings.planWeek;
    const { root } = renderComponent(<PlanView {...props({ kind: PlanViewKind.Week, week: MealPlanWeek.of(monday, []) })} />, stores());

    act(() => (root.findAll((node) => node.props['accessibilityLabel'] === plan.title && typeof node.props['onPress'] === 'function')[0]?.props as { onPress: () => void }).onPress());
    await act(async () => (root.find((node) => node.props['label'] === plan.show).props as { onPress: () => void }).onPress());
    expect(repo.suggestWeek).toHaveBeenCalledWith(monday, ['dinner'], expect.any(Number));
    expect(repo.add).not.toHaveBeenCalled();
    expect(texts(root)).toContain('Menemen');
    expect(texts(root)).toContain(plan.none);

    act(() => (root.findAll((node) => node.props['accessibilityLabel'] === plan.swapA11y.replace('{name}', 'Kısır'))[0]?.props as { onPress: () => void }).onPress());
    expect(texts(root)).toContain('Kısır');

    await act(async () => (root.find((node) => node.props['label'] === plan.add.replace('{n}', '1')).props as { onPress: () => void }).onPress());
    expect(repo.add).toHaveBeenCalledTimes(1);
    expect((repo.add as jest.Mock).mock.calls[0][0]).toMatchObject({ meal: 'dinner', recipeId: 'r-alt' });
  });

  describe('layout and sheets', () => {
    const filledWeek = (): MealPlanWeek => MealPlanWeek.of(monday, [mealPlanEntryOf({ date: '2026-10-12' })]);
    const call = (fn: unknown, ...args: unknown[]): void => {
      act(() => {
        (fn as (...a: unknown[]) => void)(...args);
      });
    };

    it('swaps the day strip for the seven-day grid and a shop bar in the page on a wide screen', () => {
      const { root } = renderComponent(<PlanView {...props({ kind: PlanViewKind.Week, week: filledWeek() }, { wide: true })} />, stores());

      expect(root.findAllByType(PlanWeekGrid)).toHaveLength(1);
      expect(root.findAllByType(PlanDayStrip)).toHaveLength(0);
      expect(root.findByType(PlanShopBar).props['wide']).toBe(true);
    });

    it('shows the strip, one day and a shop bar below the scroll on a phone', () => {
      const { root } = renderComponent(<PlanView {...props({ kind: PlanViewKind.Week, week: filledWeek() })} />, stores());

      expect(root.findAllByType(PlanWeekGrid)).toHaveLength(0);
      expect(root.findAllByType(PlanDayStrip)).toHaveLength(1);
      expect(root.findByType(PlanShopBar).props['wide']).toBe(false);
    });

    it('shows a skeleton and no meals while the week loads', () => {
      const { root } = renderComponent(<PlanView {...props({ kind: PlanViewKind.Loading })} />, stores());

      expect(root.findAllByType(PlanSkeleton)).toHaveLength(1);
      expect(root.findAllByType(PlanShopBar)).toHaveLength(0);
      expect(root.findAllByType(PlanMyWeekButton)).toHaveLength(0);
    });

    it('offers "plan my week" on the current week but not on a week already past', () => {
      const thisWeek = renderComponent(<PlanView {...props({ kind: PlanViewKind.Week, week: MealPlanWeek.of(monday, []) })} />, stores());
      const lastMonday = day('2026-10-05');
      const past = renderComponent(
        <PlanView {...props({ kind: PlanViewKind.Week, week: MealPlanWeek.of(lastMonday, []) }, { weekStart: lastMonday, isCurrentWeek: false })} />,
        stores(),
      );

      expect(thisWeek.root.findAllByType(PlanMyWeekButton)).toHaveLength(1);
      expect(past.root.findAllByType(PlanMyWeekButton)).toHaveLength(0);
    });

    it('marks today\'s tile on the empty week only while the shown week is this week', () => {
      const wednesday = day('2026-10-14');
      const current = renderComponent(<PlanView {...props({ kind: PlanViewKind.Week, week: MealPlanWeek.of(monday, []) }, { today: wednesday, selected: wednesday })} />, stores());
      const other = renderComponent(
        <PlanView {...props({ kind: PlanViewKind.Week, week: MealPlanWeek.of(monday, []) }, { today: wednesday, selected: wednesday, isCurrentWeek: false })} />,
        stores(),
      );

      expect(current.root.findByType(PlanEmptyWeek).props['todayIndex']).toBe(2);
      expect(other.root.findByType(PlanEmptyWeek).props['todayIndex']).toBeNull();
    });

    it('adds from the empty week on today when the selected day is already past', () => {
      const wednesday = day('2026-10-14');
      const { root } = renderComponent(
        <PlanView {...props({ kind: PlanViewKind.Week, week: MealPlanWeek.of(monday, []) }, { today: wednesday, selected: monday })} />,
        stores(),
      );
      expect(root.findByType(AddToPlanSheet).props['request']).toBeNull();

      call(root.findByType(PlanEmptyWeek).props['onAdd']);

      const request = root.findByType(AddToPlanSheet).props['request'] as { date: CalendarDate; meal: unknown };
      expect(request.date.equals(wednesday)).toBe(true);
      expect(request.meal).toBeNull();
    });

    it('adds from the empty week on the selected day when it is still ahead', () => {
      const friday = day('2026-10-16');
      const { root } = renderComponent(
        <PlanView {...props({ kind: PlanViewKind.Week, week: MealPlanWeek.of(monday, []) }, { selected: friday })} />,
        stores(),
      );

      call(root.findByType(PlanEmptyWeek).props['onAdd']);

      expect((root.findByType(AddToPlanSheet).props['request'] as { date: CalendarDate }).date.equals(friday)).toBe(true);
    });

    it('clears the week only after the menu and the confirmation, then closes both', async () => {
      const { root } = renderComponent(<PlanView {...props({ kind: PlanViewKind.Week, week: filledWeek() })} />, stores());
      expect(root.findByType(WeekMenuSheet).props['visible']).toBe(false);

      call(root.findByType(PlanWeekBar).props['onMenu']);
      expect(root.findByType(WeekMenuSheet).props['visible']).toBe(true);
      expect(root.findByType(WeekMenuSheet).props['canClear']).toBe(true);

      call(root.findByType(WeekMenuSheet).props['onClearWeek']);
      expect(root.findByType(ConfirmSheet).props['visible']).toBe(true);
      expect(repo.clear).not.toHaveBeenCalled();

      await act(async () => (root.findByType(ConfirmSheet).props['onConfirm'] as () => void)());

      expect(repo.clear).toHaveBeenCalledTimes(1);
      expect(root.findByType(ConfirmSheet).props['visible']).toBe(false);
    });

    it('offers nothing to clear in the menu of an empty week', () => {
      const { root } = renderComponent(<PlanView {...props({ kind: PlanViewKind.Week, week: MealPlanWeek.of(monday, []) })} />, stores());

      expect(root.findByType(WeekMenuSheet).props['canClear']).toBe(false);
      expect(root.findAllByType(PlanShoppingSheet)).toHaveLength(1);
    });

    it('mounts no shopping sheet while the week is not loaded, and opens it from the shop bar once it is', () => {
      const loading = renderComponent(<PlanView {...props({ kind: PlanViewKind.Loading })} />, stores());
      expect(loading.root.findAllByType(PlanShoppingSheet)).toHaveLength(0);

      const { root } = renderComponent(<PlanView {...props({ kind: PlanViewKind.Week, week: filledWeek() })} />, stores());
      expect(root.findByType(PlanShoppingSheet).props['visible']).toBe(false);
      call(root.findByType(PlanShopBar).props['onPress']);
      expect(root.findByType(PlanShoppingSheet).props['visible']).toBe(true);
    });

    it('opens the meal actions for the meal whose options were tapped, moves it from there, and closes', () => {
      const entry = mealPlanEntryOf({ id: 'e-7', date: '2026-10-12' });
      const { root } = renderComponent(<PlanView {...props({ kind: PlanViewKind.Week, week: MealPlanWeek.of(monday, [entry]) })} />, stores());
      expect(root.findByType(MealActionsSheet).props['entry']).toBeNull();
      expect(root.findByType(MoveMealSheet).props['entry']).toBeNull();

      call(root.findByType(PlanDaySection).props['onOptions'], entry);
      expect((root.findByType(MealActionsSheet).props['entry'] as { id: string }).id).toBe('e-7');
      expect(root.findByType(MoveMealSheet).props['entry']).toBeNull();

      call(root.findByType(MealActionsSheet).props['onMove'], entry);
      expect(root.findByType(MealActionsSheet).props['entry']).toBeNull();
      expect((root.findByType(MoveMealSheet).props['entry'] as { id: string }).id).toBe('e-7');

      call(root.findByType(MoveMealSheet).props['onClose']);
      expect(root.findByType(MoveMealSheet).props['entry']).toBeNull();
    });
  });
});
