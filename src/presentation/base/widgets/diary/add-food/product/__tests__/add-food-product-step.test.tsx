/** The product step: loading, failure with retry, and the loaded form with its optional variant and source note. */
import { NetworkFailure } from '@core/failure';
import { StoreStatus } from '@application/store/store-status';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { nutrientsOf } from '@domain/diary/__fixtures__/nutrients-of';
import { MealSlot } from '@domain/diary/meal-slot';
import { FoodQuantity } from '@domain/diary/foods/units/food-quantity';
import { productOf } from '@application/diary/foods/__fixtures__/food-fixtures';
import { AddFoodProductStep, type AddFoodProductStepProps } from '@presentation/base/widgets/diary/add-food/product/add-food-product-step';
import type { ProductStepModelType } from '@presentation/base/widgets/diary/add-food/state/product/product-step-model';
import { pressByLabel, pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { planMealLabel } from '@presentation/base/utils/meal-plan/plan-meal-label';
import { t } from '@presentation/i18n';

const handlers = () => ({
  onBack: jest.fn(),
  onRetry: jest.fn(),
  onVariantChange: jest.fn(),
  onUnitChange: jest.fn(),
  onIncrement: jest.fn(),
  onDecrement: jest.fn(),
  onMealChange: jest.fn(),
});

const loaded = (quantityUnit: 'glass' | 'ml', overrides: Parameters<typeof productOf>[0] = {}, withVariants = false): ProductStepModelType => {
  const product = productOf(overrides).loggable();
  const unit = product.units.find((candidate) => candidate.key === quantityUnit);
  if (unit === undefined) throw new Error('fixture unit missing');
  return {
    status: StoreStatus.Loaded,
    product,
    variants: withVariants
      ? [
          { key: 'v1', name: 'Klasik', per100: nutrientsOf({ calories: 38 }), unitKeys: ['ml'] },
          { key: 'v2', name: 'Az yağlı', per100: nutrientsOf({ calories: 30 }), unitKeys: ['ml'] },
        ]
      : [],
    variantIndex: 0,
    quantity: FoodQuantity.of(unit, 1),
  };
};

const mount = (model: ProductStepModelType, extra: Partial<AddFoodProductStepProps> = {}) => {
  const fns = handlers();
  const { root } = renderComponent(
    <AddFoodProductStep model={model} date={CalendarDate.of(2026, 10, 12)} meal={MealSlot.Lunch} canGoBack={false} {...fns} {...extra} />,
  );
  return { root, fns };
};

describe('AddFoodProductStep', () => {
  it('shows only a skeleton while loading', () => {
    const { root } = mount({ status: StoreStatus.Loading });

    expect(textContent(root)).not.toContain(t().diary.amount);
  });

  it('says the load failed and retries from the button', () => {
    const { root, fns } = mount({ status: StoreStatus.Error, failure: new NetworkFailure('offline') });

    expect(textContent(root)).toContain(t().diary.loadFailed);
    pressByText(root, t().diary.tryAgain);

    expect(fns.onRetry).toHaveBeenCalledTimes(1);
  });

  it('draws no variant picker for a product with one variant', () => {
    const { root } = mount(loaded('glass'));

    expect(textContent(root)).not.toContain(t().diary.variant);
    expect(textContent(root)).toContain(t().diary.amount);
  });

  it('lets the user change variant, unit, amount and meal', () => {
    const { root, fns } = mount(loaded('glass', {}, true));

    pressByText(root, 'Az yağlı');
    pressByLabel(root, t().diary.increaseAmount);
    pressByLabel(root, t().diary.decreaseAmount);
    pressByText(root, 'ml');
    pressByText(root, planMealLabel(t(), MealSlot.Dinner));

    expect(textContent(root)).toContain(t().diary.variant);
    expect(fns.onVariantChange).toHaveBeenCalledWith(1);
    expect(fns.onIncrement).toHaveBeenCalledTimes(1);
    expect(fns.onDecrement).toHaveBeenCalledTimes(1);
    expect(fns.onUnitChange).toHaveBeenCalledWith({ key: 'ml', amount: 1 });
    expect(fns.onMealChange).toHaveBeenCalledWith(MealSlot.Dinner);
  });

  it('relates a counted unit to its base amount, and shows nothing of the kind for the base unit', () => {
    const counted = mount(loaded('glass'));
    const base = mount(loaded('ml'));

    expect(textContent(counted.root).some((text) => text.startsWith('='))).toBe(true);
    expect(textContent(base.root).some((text) => text.startsWith('='))).toBe(false);
  });

  it('notes where a branded pack comes from, and only then', () => {
    const branded = mount(loaded('glass', { source: 'openfoodfacts', offBarcode: '869', brand: 'Sütaş', packSize: '1 L' }));
    const curated = mount(loaded('glass'));

    expect(textContent(branded.root).some((text) => text.startsWith('Values per 100'))).toBe(true);
    expect(textContent(curated.root).some((text) => text.startsWith('Values per 100'))).toBe(false);
  });

  it('goes back from the header when allowed', () => {
    const { root, fns } = mount(loaded('glass'), { canGoBack: true });

    pressByLabel(root, t().common.back);

    expect(fns.onBack).toHaveBeenCalledTimes(1);
  });
});
