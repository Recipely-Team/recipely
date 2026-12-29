import { MealSlot } from '@domain/diary/meal-slot';
import { FoodLogEntryEntity } from '@domain/diary/food-log-entry-entity';
import { nutrientsOf } from '@domain/diary/__fixtures__/nutrients-of';
import { foodLogEntryOf } from '@domain/diary/__fixtures__/food-log-entry-of';

describe('FoodLogEntryEntity.changesTo', () => {
  const entry = foodLogEntryOf({ servings: 1, meal: MealSlot.Lunch });

  it('is null when nothing changed, so an untouched Save just closes', () => {
    expect(entry.changesTo(1, MealSlot.Lunch)).toBeNull();
  });

  it('carries only the fields that changed', () => {
    expect(entry.changesTo(1.5, MealSlot.Lunch)).toEqual({ servings: 1.5 });
    expect(entry.changesTo(1, MealSlot.Dinner)).toEqual({ meal: MealSlot.Dinner });
    expect(entry.changesTo(2, MealSlot.Snacks)).toEqual({ servings: 2, meal: MealSlot.Snacks });
  });
});

describe('FoodLogEntryEntity.toNew', () => {
  it('logs the same food again — what Undo after a removal sends back', () => {
    const entry = foodLogEntryOf({ servings: 1.5, meal: MealSlot.Dinner });
    const again = entry.toNew();
    expect(again).toMatchObject({ date: entry.date, meal: MealSlot.Dinner, name: entry.name, servings: 1.5, recipeId: entry.recipeId });
    expect(again.nutrients).toBe(entry.nutrients);
  });
});

describe('FoodLogEntryEntity.create', () => {
  const props = (over: Record<string, unknown> = {}) => {
    const base = foodLogEntryOf();
    return {
      id: 'e1', date: base.date, meal: base.meal, name: 'Menemen', servings: 1, nutrients: base.nutrients,
      recipeId: null, recipeImageUrl: null, product: null, ...over,
    } as Parameters<typeof FoodLogEntryEntity.create>[0];
  };
  const product = { source: 'curated', foodVariantId: 'v1', offBarcode: null, unitKey: 'g', unitAmount: 1 } as const;

  it.each([['id', { id: ' ' }], ['name', { name: '' }]])('returns ValidationFailure when %s is blank', (field, over) => {
    const result = FoodLogEntryEntity.create(props(over));

    expect(!result.ok && result.failure.field).toBe(field);
  });

  it.each([0, -1, 20.5, Number.NaN])('returns ValidationFailure for %p servings of a plain entry', (servings) => {
    expect(FoodLogEntryEntity.create(props({ servings })).ok).toBe(false);
  });

  it('allows up to 20 servings of a plain entry', () => {
    expect(FoodLogEntryEntity.create(props({ servings: 20 })).ok).toBe(true);
  });

  it('allows a product quantity far above the servings cap (250 g, 1 L)', () => {
    expect(FoodLogEntryEntity.create(props({ servings: 1000, product })).ok).toBe(true);
    expect(FoodLogEntryEntity.create(props({ servings: 5001, product })).ok).toBe(false);
  });

  it('exposes what it was built from', () => {
    const entry = foodLogEntryOf({ recipeImageUrl: 'https://img/r.png', product });

    expect(entry.servings).toBe(1);
    expect(entry.recipeImageUrl).toBe('https://img/r.png');
    expect(entry.product).toBe(product);
    expect(entry.isQuickAdd).toBe(false);
  });

  it('is a quick add when it has neither a recipe nor a product', () => {
    expect(foodLogEntryOf({ recipeId: null, product: null }).isQuickAdd).toBe(true);
  });
});

describe('FoodLogEntryEntity.loggedProduct and food', () => {
  it('has no product to log again for a recipe entry', () => {
    expect(foodLogEntryOf().loggedProduct()).toBeNull();
  });

  it('rebuilds the product and the quantity it was logged with', () => {
    const entry = foodLogEntryOf({
      recipeId: null, servings: 250, name: 'Ayran',
      product: { source: 'curated', foodVariantId: 'v1', offBarcode: null, unitKey: 'ml', unitAmount: 1 },
    });

    const logged = entry.loggedProduct();

    expect(logged?.product.name).toBe('Ayran');
    expect(logged?.quantity.baseAmount).toBe(250);
  });

  it('answers one serving of the food, whatever amount was logged', () => {
    const entry = foodLogEntryOf({ servings: 2, nutrients: nutrientsOf({ calories: 600 }) });

    expect(entry.food().perServing.calories).toBe(300);
  });
});
