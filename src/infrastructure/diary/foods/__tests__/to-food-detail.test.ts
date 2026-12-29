import { toFoodDetail } from '@infrastructure/diary/foods/read/to-food-detail';
import type { FoodDetailDto } from '@infrastructure/diary/foods/dtos/food-detail-dto';

const variant = (overrides: Partial<FoodDetailDto['variants'][number]> = {}): FoodDetailDto['variants'][number] => ({
  foodVariantId: 'v1', name: 'Klasik', per100: { kcal: 38, protein: 1.7, carbs: 2.5, fat: 2, fiber: 0 }, servingUnits: [{ key: 'glass', amount: 200 }], ...overrides,
});

const detail = (overrides: Partial<FoodDetailDto> = {}): FoodDetailDto => ({
  source: 'curated', foodId: 'f1', offBarcode: null, kind: 'drink', category: 'dairy', name: 'Ayran', brand: null, packSize: null,
  unit: 'ml', imageUrl: null, variants: [variant()], ...overrides,
});

describe('toFoodDetail', () => {
  it('maps a product with its variants', () => {
    const result = toFoodDetail(detail({ variants: [variant(), variant({ foodVariantId: 'v2', name: 'Az yağlı' })] }));

    expect(result.ok && [result.value.name, result.value.variants.map((v) => v.foodVariantId)]).toEqual(['Ayran', ['v1', 'v2']]);
  });

  it.each([
    ['an unknown source', { source: 'martian' }],
    ['an unknown kind', { kind: 'gas' }],
    ['an unknown base unit', { unit: 'parsec' }],
  ])('fails on %s, so the product opens as an error, not a wrong one', (_name, overrides) => {
    expect(toFoodDetail(detail(overrides)).ok).toBe(false);
  });

  it('drops a variant with unreadable figures and keeps the others', () => {
    const bad = variant({ foodVariantId: 'bad', per100: { kcal: -1, protein: null, carbs: null, fat: null, fiber: null } });
    const result = toFoodDetail(detail({ variants: [bad, variant({ foodVariantId: 'ok' })] }));

    expect(result.ok && result.value.variants.map((v) => v.foodVariantId)).toEqual(['ok']);
  });

  it('fails when no variant is readable, rather than offering a product with nothing to log', () => {
    const bad = variant({ per100: { kcal: -1, protein: null, carbs: null, fat: null, fiber: null } });

    expect(toFoodDetail(detail({ variants: [bad] })).ok).toBe(false);
    expect(toFoodDetail(detail({ variants: [] })).ok).toBe(false);
  });
});
