import { RecentFoodKind } from '@domain/diary/foods/search/recent-food-kind';
import type { RecentFoodDto } from '@infrastructure/diary/dtos/recent-food-dto';
import { toRecentFood } from '@infrastructure/diary/foods/read/to-recent-food';

const recipeRow = (overrides: Partial<RecentFoodDto> = {}): RecentFoodDto => ({
  name: 'Menemen', servings: 1, calories: 300, protein: 20, carbs: 10, fat: 15, fiber: 2, recipeId: 'r1', recipeImageUrl: null, ...overrides,
});

const productRow = (product: Partial<NonNullable<RecentFoodDto['product']>> = {}, overrides: Partial<RecentFoodDto> = {}): RecentFoodDto => ({
  name: 'Ayran', servings: 2, calories: 76, protein: 3, carbs: 5, fat: 4, fiber: 0, recipeId: null, recipeImageUrl: null,
  product: {
    source: 'curated', foodVariantId: 'v1', offBarcode: null, unitKey: 'glass', unitAmount: 200, foodId: 'f1',
    perUnit: { kcal: 38, protein: 1.5, carbs: 2.5, fat: 2, fiber: 0 }, ...product,
  },
  ...overrides,
});

describe('toRecentFood', () => {
  describe('a recipe or quick-add row', () => {
    it('re-logs as one serving of that recipe, keyed by recipe and name', () => {
      const result = toRecentFood(recipeRow());
      expect(result.ok && result.value.kind === RecentFoodKind.Food && [result.value.key, result.value.food.name]).toEqual(['r1:Menemen', 'Menemen']);
    });

    it('keys a quick add (no recipe) by its name alone, so two quick adds with different names stay apart', () => {
      const a = toRecentFood(recipeRow({ recipeId: null, name: 'Çay' }));
      const b = toRecentFood(recipeRow({ recipeId: null, name: 'Simit' }));
      expect([a.ok && a.value.key, b.ok && b.value.key]).toEqual([':Çay', ':Simit']);
    });

    it('fails with a validation failure for a row whose nutrients are unreadable, so the list skips it', () => {
      const result = toRecentFood(recipeRow({ calories: -1 }));
      expect(result.ok).toBe(false);
    });
  });

  describe('a product row', () => {
    it('re-logs at the unit and quantity it was logged in', () => {
      const result = toRecentFood(productRow());
      expect(result.ok && result.value.kind === RecentFoodKind.Product && [result.value.product.name, result.value.quantity.unit.key, result.value.quantity.value]).toEqual(['Ayran', 'glass', 2]);
    });

    it.each([
      ['its variant id', {}, 'curated:v1:glass'],
      ['its barcode when it has no variant', { foodVariantId: null, offBarcode: '869000' }, 'curated:869000:glass'],
      ['its name when it has neither', { foodVariantId: null, offBarcode: null }, 'curated:Ayran:glass'],
    ])('is keyed by %s', (_name, product, key) => {
      const result = toRecentFood(productRow(product));
      expect(result.ok && result.value.key).toBe(key);
    });

    it('fails when the source is one the app does not know', () => {
      expect(toRecentFood(productRow({ source: 'martian' })).ok).toBe(false);
    });

    it('fails when the per-unit nutrients are unreadable', () => {
      expect(toRecentFood(productRow({ perUnit: { kcal: -5, protein: 0, carbs: 0, fat: 0, fiber: 0 } })).ok).toBe(false);
    });

    it('clamps a quantity below the unit step instead of failing, so an entry logged elsewhere still opens', () => {
      const result = toRecentFood(productRow({}, { servings: 0.1 }));
      expect(result.ok && result.value.kind === RecentFoodKind.Product && result.value.quantity.value).toBe(0.5);
    });
  });
});
