import { toFoodProduct } from '@infrastructure/diary/foods/read/to-food-product';
import type { FoodProductDto } from '@infrastructure/diary/foods/dtos/food-product-dto';

const row = (overrides: Partial<FoodProductDto> = {}): FoodProductDto => ({
  source: 'curated', foodId: 'f1', foodVariantId: 'v1', offBarcode: null, kind: 'drink', category: 'dairy', name: 'Ayran',
  variantName: 'Klasik', variantCount: 3, brand: null, packSize: null, unit: 'ml',
  per100: { kcal: 38, protein: 1.7, carbs: 2.5, fat: 2, fiber: 0 }, servingUnits: [{ key: 'glass', amount: 200 }], imageUrl: null, ...overrides,
});

describe('toFoodProduct', () => {
  it('maps a catalogue row with its serving units', () => {
    const result = toFoodProduct(row());

    expect(result.ok && [result.value.displayName, result.value.variantCount]).toEqual(['Ayran · Klasik', 3]);
  });

  it.each([
    ['an unknown source', { source: 'martian' }],
    ['an unknown kind', { kind: 'gas' }],
    ['an unknown base unit', { unit: 'parsec' }],
    ['negative calories', { per100: { kcal: -1, protein: null, carbs: null, fat: null, fiber: null } }],
  ])('fails on %s, so the list skips the row instead of showing wrong numbers', (_name, overrides) => {
    expect(toFoodProduct(row(overrides)).ok).toBe(false);
  });
});
