import { act } from 'react-test-renderer';
import { ok, fail } from '@core/result/result-helpers';
import { NetworkFailure } from '@core/failure';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { LoggableFood } from '@domain/diary/entry/loggable-food';
import { MealSlot } from '@domain/diary/meal-slot';
import { foodLogEntryOf } from '@domain/diary/__fixtures__/food-log-entry-of';
import { nutrientsOf } from '@domain/diary/__fixtures__/nutrients-of';
import type { ApplicationStores } from '@application/di/application-stores';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { LoggableProduct } from '@domain/diary/foods/loggable-product';
import { FoodQuantity } from '@domain/diary/foods/units/food-quantity';
import { RecentFoodKind } from '@domain/diary/foods/search/recent-food-kind';
import { AddFoodStep } from '@presentation/base/widgets/diary/add-food/state/add-food-step';
import { showErrorToast, showSuccessToast, showWarningToast } from '@presentation/base/feedback/show-toast';
import { useAddFoodFlow } from '@presentation/base/hooks/diary/use-add-food-flow';
import { AddFoodRequestKind } from '@presentation/base/widgets/diary/add-food/request/add-food-request-kind';
import type { AddFoodRequestType } from '@presentation/base/widgets/diary/add-food/request/add-food-request';
import type { AddFoodFlow } from '@presentation/base/widgets/diary/add-food/state/add-food-flow';
import { StoreStatus } from '@application/store/store-status';
import { configureFoodCatalogStore } from '@application/diary/foods/food-catalog-store';
import { ListFoodCategoriesUseCase } from '@application/diary/foods/browse/list-food-categories-use-case';
import { ListFoodProductsUseCase } from '@application/diary/foods/browse/list-food-products-use-case';
import { ListRecentFoodPageUseCase } from '@application/diary/foods/browse/list-recent-food-page-use-case';
import { LoadFoodDetailUseCase } from '@application/diary/foods/detail/load-food-detail-use-case';
import { fakeFoodCatalogRepository, productOf } from '@application/diary/foods/__fixtures__/food-fixtures';
import { FoodDetail } from '@domain/diary/foods/product/food-detail';
import { MealMatchKind } from '@domain/diary/meal/meal-match-kind';
import { mealCandidateOf } from '@domain/diary/__fixtures__/meal-candidate-of';

jest.mock('@presentation/base/feedback/show-toast', () => ({
  showErrorToast: jest.fn(),
  showSuccessToast: jest.fn(),
  showWarningToast: jest.fn(),
}));

const date = CalendarDate.of(2026, 9, 29);
const food = LoggableFood.of({ name: 'Menemen', perServing: nutrientsOf({ calories: 300, protein: 20 }), recipeId: 'r1', imageUrl: null });

/** Ayran with two variants, a glass of 200 ml, per 100 ml: 38 / 26 kcal. */
const ayranDetail = () =>
  FoodDetail.create({
    source: 'curated', foodId: 'f1', offBarcode: null, kind: 'drink', category: 'dairy', name: 'Ayran', brand: null, packSize: null,
    unit: 'ml', imageUrl: null,
    variants: [
      { foodVariantId: 'v1', name: 'Klasik', per100: nutrientsOf({ calories: 38, protein: 1.7 }), servingUnits: [{ key: 'glass', amount: 200 }] },
      { foodVariantId: 'v2', name: 'Az yağlı', per100: nutrientsOf({ calories: 26, protein: 1.5 }), servingUnits: [{ key: 'glass', amount: 200 }] },
    ],
  });

const catalog = (detail = ayranDetail()) => {
  const repo = fakeFoodCatalogRepository();
  repo.getProduct.mockResolvedValue(detail);
  const foodCatalogStore = configureFoodCatalogStore({
    listCategories: new ListFoodCategoriesUseCase(repo),
    listProducts: new ListFoodProductsUseCase(repo),
    listRecent: new ListRecentFoodPageUseCase(repo),
    loadDetail: new LoadFoodDetailUseCase(repo),
  });
  return { repo, foodCatalogStore };
};

const setup = (request: AddFoodRequestType, onOpenDiary?: () => void, detail = ayranDetail()) => {
  const actions = {
    addEntry: jest.fn().mockResolvedValue(ok(foodLogEntryOf())),
    updateEntry: jest.fn().mockResolvedValue(ok(foodLogEntryOf())),
    deleteEntry: jest.fn().mockResolvedValue(ok(undefined)),
  };
  const diaryStore = { getState: () => actions };
  const { repo, foodCatalogStore } = catalog(detail);
  const onClose = jest.fn();
  const flow: { current: AddFoodFlow | null } = { current: null };
  const Probe = (): null => {
    flow.current = useAddFoodFlow(request, onClose, onOpenDiary);
    return null;
  };
  renderComponent(<Probe />, { diaryStore, foodCatalogStore } as unknown as Partial<ApplicationStores>);
  const get = (): AddFoodFlow => {
    if (flow.current === null) throw new Error('not rendered');
    return flow.current;
  };
  return { actions, onClose, get, repo };
};

describe('useAddFoodFlow', () => {
  beforeEach(() => jest.clearAllMocks());

  it('logMeal adds each ticked meal item to the sheet’s day and meal through the diary store, then closes', async () => {
    const { actions, onClose, get } = setup({ kind: AddFoodRequestKind.Pick, date, meal: null });
    const quick = mealCandidateOf({ label: 'Salad', match: { kind: MealMatchKind.None, id: null, name: null }, estimated: true });
    let saved: readonly boolean[] = [];
    await act(async () => {
      saved = await get().logMeal([mealCandidateOf().withGrams(300), quick], MealSlot.Lunch);
    });
    expect(saved).toEqual([true, true]);
    const [food, salad] = actions.addEntry.mock.calls.map((call) => call[0]);
    expect([food.date.value, food.meal, food.servings, food.product?.foodVariantId, food.product?.unitKey, food.nutrients.calories]).toEqual([
      '2026-09-29', MealSlot.Lunch, 300, 'v1', 'g', 400,
    ]);
    expect([salad.name, salad.servings, salad.product]).toEqual(['Salad', 1, null]);
    expect(onClose).toHaveBeenCalled();
    expect(showSuccessToast).toHaveBeenCalled();
  });

  it('logMeal keeps the sheet open and warns when only some items were saved', async () => {
    const { actions, onClose, get } = setup({ kind: AddFoodRequestKind.Pick, date, meal: null });
    actions.addEntry.mockResolvedValueOnce(ok(foodLogEntryOf())).mockResolvedValueOnce(fail(new NetworkFailure('offline')));
    let saved: readonly boolean[] = [];
    await act(async () => {
      saved = await get().logMeal([mealCandidateOf(), mealCandidateOf({ label: 'Tea' })], MealSlot.Dinner);
    });
    expect(saved).toEqual([true, false]);
    expect(onClose).not.toHaveBeenCalled();
    expect(showWarningToast).toHaveBeenCalled();
  });

  it('logs the chosen amount to the request’s day and meal, then closes with a "Diary" action', async () => {
    const openDiary = jest.fn();
    const { actions, onClose, get } = setup({ kind: AddFoodRequestKind.Food, date, meal: MealSlot.Dinner, food }, openDiary);
    act(() => get().increment());
    await act(async () => get().submit());
    const entry = actions.addEntry.mock.calls[0][0];
    expect(entry.date.value).toBe('2026-09-29');
    expect(entry.meal).toBe(MealSlot.Dinner);
    expect(entry.servings).toBe(1.5);
    expect(entry.nutrients.calories).toBe(450);
    expect(onClose).toHaveBeenCalled();
    expect(showSuccessToast).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ onRetry: openDiary }));
  });

  it('stays open and shows the failure when the add is refused', async () => {
    const { actions, onClose, get } = setup({ kind: AddFoodRequestKind.Food, date, meal: null, food });
    const failure = new NetworkFailure('offline');
    actions.addEntry.mockResolvedValueOnce(fail(failure));
    await act(async () => get().submit());
    expect(onClose).not.toHaveBeenCalled();
    expect(showErrorToast).toHaveBeenCalledWith(failure);
  });

  it('closes an untouched edit without a request, and sends only what changed', async () => {
    const entry = foodLogEntryOf({ servings: 1, meal: MealSlot.Lunch });
    const first = setup({ kind: AddFoodRequestKind.Edit, entry });
    await act(async () => first.get().submit());
    expect(first.actions.updateEntry).not.toHaveBeenCalled();
    expect(first.onClose).toHaveBeenCalled();

    const second = setup({ kind: AddFoodRequestKind.Edit, entry });
    act(() => second.get().setMeal(MealSlot.Snacks));
    await act(async () => second.get().submit());
    expect(second.actions.updateEntry).toHaveBeenCalledWith(entry, { meal: MealSlot.Snacks });
  });

  it('counts every stepper tap, even two inside one render', () => {
    const { get } = setup({ kind: AddFoodRequestKind.Food, date, meal: null, food });
    const flow = get();
    act(() => {
      flow.increment();
      flow.increment();
    });
    expect(get().servings.value).toBe(2);
  });

  it('logs a listed product: its variants load, one glass by default, totals for the amount, with the product reference', async () => {
    const { actions, get } = setup({ kind: AddFoodRequestKind.Pick, date, meal: MealSlot.Lunch });
    await act(async () => get().chooseProduct(productOf({ foodVariantId: 'v2' })));
    const ready = get().product;
    expect(ready?.status === StoreStatus.Loaded && [ready.product.name, ready.quantity.unit.key, ready.quantity.value]).toEqual([
      'Ayran · Az yağlı', 'glass', 1,
    ]);
    act(() => get().incrementAmount());
    expect(get().footerCalories).toBeCloseTo(78);
    act(() => get().setUnit({ key: 'ml', amount: 1 }));
    expect(get().footerCalories).toBeCloseTo(78);
    act(() => get().setVariant(0));
    expect(get().footerCalories).toBeCloseTo(114);
    await act(async () => get().submit());
    const entry = actions.addEntry.mock.calls[0][0];
    expect([entry.name, entry.servings, entry.recipeId]).toEqual(['Ayran · Klasik', 300, null]);
    expect(entry.product).toEqual({ source: 'curated', foodVariantId: 'v1', offBarcode: null, unitKey: 'ml', unitAmount: 1 });
  });

  // The stepper went dead: a quantity in a unit the new variant lacks was kept and stepped, while the screen showed the default.
  it('restarts the amount when the new variant lacks the chosen unit, and the stepper keeps working', async () => {
    const tea = FoodDetail.create({
      source: 'curated', foodId: 'f2', offBarcode: null, kind: 'drink', category: 'drinks', name: 'Tea', brand: null, packSize: null,
      unit: 'ml', imageUrl: null,
      variants: [
        { foodVariantId: 't1', name: 'Black', per100: nutrientsOf({ calories: 1 }), servingUnits: [{ key: 'teaGlass', amount: 100 }] },
        { foodVariantId: 't2', name: 'With sugar', per100: nutrientsOf({ calories: 20 }), servingUnits: [] },
      ],
    });
    const { get } = setup({ kind: AddFoodRequestKind.Pick, date, meal: MealSlot.Lunch }, undefined, tea);
    await act(async () => get().chooseProduct(productOf({ foodId: 'f2', foodVariantId: 't1' })));
    act(() => get().incrementAmount());
    act(() => get().setVariant(1));
    const amountOf = (): [string, number] | null => {
      const model = get().product;
      return model?.status === StoreStatus.Loaded ? [model.quantity.unit.key, model.quantity.value] : null;
    };
    expect(amountOf()).toEqual(['ml', 100]);
    act(() => get().incrementAmount());
    expect(amountOf()).toEqual(['ml', 150]);
  });

  it('edits a product entry by its quantity, which the server rescales', async () => {
    const entry = foodLogEntryOf({
      name: 'Ayran · Az yağlı', servings: 1, nutrients: nutrientsOf({ calories: 52 }), recipeId: null,
      product: { source: 'curated', foodVariantId: 'v2', offBarcode: null, unitKey: 'glass', unitAmount: 200 },
    });
    const { actions, get } = setup({ kind: AddFoodRequestKind.Edit, entry });
    expect(get().product?.status).toBe(StoreStatus.Loaded);
    act(() => get().incrementAmount());
    expect(get().footerCalories).toBeCloseTo(78);
    await act(async () => get().submit());
    expect(actions.updateEntry).toHaveBeenCalledWith(entry, { servings: 1.5 });
  });

  it('removes an edited entry', async () => {
    const entry = foodLogEntryOf();
    const { actions, onClose, get } = setup({ kind: AddFoodRequestKind.Edit, entry });
    await act(async () => get().remove());
    expect(onClose).toHaveBeenCalled();
    expect(actions.deleteEntry).toHaveBeenCalledWith(entry);
  });

  describe('navigation between the steps', () => {
    it('opens a recipe from the pick list on its detail step and steps servings down but never below the minimum', () => {
      const { get } = setup({ kind: AddFoodRequestKind.Pick, date, meal: null });
      expect(get().step).toBe(AddFoodStep.Pick);
      act(() => get().choose(food));
      act(() => get().increment());
      act(() => get().decrement());
      expect([get().step, get().canGoBack, get().food?.name, get().servings.value]).toEqual([AddFoodStep.Detail, true, 'Menemen', 1]);
      act(() => get().decrement());
      act(() => get().decrement());
      expect(get().servings.value).toBeGreaterThan(0);
    });

    it('back returns to the pick list and closes the opened product', async () => {
      const { get } = setup({ kind: AddFoodRequestKind.Pick, date, meal: null });
      await act(async () => get().chooseProduct(productOf({ foodVariantId: 'v1' })));
      expect(get().step).toBe(AddFoodStep.Product);
      act(() => get().back());
      expect([get().step, get().canGoBack, get().product]).toEqual([AddFoodStep.Pick, false, null]);
    });

    it('re-logging a recent recipe opens its detail at one serving', () => {
      const { get } = setup({ kind: AddFoodRequestKind.Pick, date, meal: null });
      act(() => get().chooseRecent({ kind: RecentFoodKind.Food, key: 'k1', food }));
      expect([get().step, get().food?.name, get().servings.value]).toEqual([AddFoodStep.Detail, 'Menemen', 1]);
    });

    it('re-logging a recent product opens it at the unit and amount it was logged in, and the stepper steps down', () => {
      const { get } = setup({ kind: AddFoodRequestKind.Pick, date, meal: null });
      const logged = LoggableProduct.fromLogged(
        'Ayran',
        { source: 'curated', foodVariantId: 'v1', offBarcode: null, unitKey: 'glass', unitAmount: 200 },
        nutrientsOf({ calories: 76 }),
      );
      const quantity = FoodQuantity.of({ key: 'glass', amount: 200 }, 2);
      act(() => get().chooseRecent({ kind: RecentFoodKind.Product, key: 'k2', product: logged, quantity }));
      expect(get().step).toBe(AddFoodStep.Product);
      const amountOf = () => {
        const model = get().product;
        return model?.status === StoreStatus.Loaded ? model.quantity.value : null;
      };
      expect(amountOf()).toBe(2);
      act(() => get().incrementAmount());
      expect(amountOf()).toBe(2.5);
      act(() => get().decrementAmount());
      expect(amountOf()).toBe(2);
    });

    it('retryProduct fetches the listed product again after a failed load', async () => {
      const { repo, get } = setup({ kind: AddFoodRequestKind.Pick, date, meal: null });
      repo.getProduct.mockResolvedValueOnce(fail(new NetworkFailure('offline')));
      await act(async () => get().chooseProduct(productOf({ foodVariantId: 'v1' })));
      const callsBefore = repo.getProduct.mock.calls.length;
      await act(async () => get().retryProduct());
      expect(repo.getProduct.mock.calls.length).toBe(callsBefore + 1);
    });

    it('retryProduct does nothing on a step that has no product to fetch', async () => {
      const { repo, get } = setup({ kind: AddFoodRequestKind.Pick, date, meal: null });
      await act(async () => get().retryProduct());
      expect(repo.getProduct).not.toHaveBeenCalled();
    });

    it('submit on the pick step writes nothing', async () => {
      const { actions, onClose, get } = setup({ kind: AddFoodRequestKind.Pick, date, meal: null });
      await act(async () => get().submit());
      expect(actions.addEntry).not.toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();
    });

    it('submitQuickAdd logs one serving on the sheet’s day in the chosen meal', async () => {
      const { actions, get } = setup({ kind: AddFoodRequestKind.Pick, date, meal: null });
      await act(async () => get().submitQuickAdd(food, MealSlot.Snacks));
      const entry = actions.addEntry.mock.calls[0][0];
      expect([entry.date.value, entry.meal, entry.servings]).toEqual(['2026-09-29', MealSlot.Snacks, 1]);
    });

    it('setUnit, setVariant and the amount steppers ignore a flow that is not on the product step', () => {
      const { get } = setup({ kind: AddFoodRequestKind.Food, date, meal: null, food });
      act(() => {
        get().setVariant(1);
        get().setUnit({ key: 'ml', amount: 1 });
        get().incrementAmount();
      });
      expect([get().step, get().servings.value]).toEqual([AddFoodStep.Detail, 1]);
    });

    it('a new request replaces the sheet state, and a null request keeps what was on screen for the exit animation', () => {
      const other = LoggableFood.of({ name: 'Çorba', perServing: nutrientsOf({ calories: 120 }), recipeId: 'r2', imageUrl: null });
      let request: AddFoodRequestType | null = null;
      const actions = { addEntry: jest.fn(), updateEntry: jest.fn(), deleteEntry: jest.fn() };
      const { foodCatalogStore } = catalog();
      const handle = renderHookIn(() => useAddFoodFlow(request, jest.fn(), undefined), {
        diaryStore: { getState: () => actions },
        foodCatalogStore,
      } as unknown as Partial<ApplicationStores>);
      expect(handle.current.food).toBeNull();
      request = { kind: AddFoodRequestKind.Food, date, meal: null, food };
      handle.rerender();
      expect(handle.current.food?.name).toBe('Menemen');
      request = null;
      handle.rerender();
      expect(handle.current.food?.name).toBe('Menemen');
      request = { kind: AddFoodRequestKind.Food, date, meal: null, food: other };
      handle.rerender();
      expect(handle.current.food?.name).toBe('Çorba');
    });

    it('ignores every action while the sheet has never been opened', () => {
      const { foodCatalogStore } = catalog();
      const handle = renderHookIn(() => useAddFoodFlow(null, jest.fn(), undefined), { foodCatalogStore } as unknown as Partial<ApplicationStores>);
      act(() => handle.current.choose(food));
      expect([handle.current.step, handle.current.food]).toEqual([AddFoodStep.Pick, null]);
    });

    it('the servings stepper does nothing on the pick step', () => {
      const { get } = setup({ kind: AddFoodRequestKind.Pick, date, meal: null });
      act(() => get().increment());
      expect(get().servings.value).toBe(1);
    });

    it('picking a variant index the product lacks drops the stepped amount instead of crashing', async () => {
      const { get } = setup({ kind: AddFoodRequestKind.Pick, date, meal: MealSlot.Lunch });
      await act(async () => get().chooseProduct(productOf({ foodVariantId: 'v1' })));
      act(() => get().incrementAmount());
      act(() => get().setVariant(9));
      expect(get().step).toBe(AddFoodStep.Product);
    });
  });
});
