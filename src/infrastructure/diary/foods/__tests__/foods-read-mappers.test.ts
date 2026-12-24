import { toFoodCategory } from '@infrastructure/diary/foods/read/to-food-category';
import { toRecipeFoodHit } from '@infrastructure/diary/foods/read/to-recipe-food-hit';
import type { RecipeHitDto } from '@infrastructure/diary/foods/dtos/recipe-hit-dto';

const hit = (overrides: Partial<RecipeHitDto> = {}): RecipeHitDto => ({
  id: 'r1', name: 'Menemen', image: 'https://cdn.test/m.jpg', servings: 2, caloriesPerServing: 300, protein: 20, carbs: 10, fat: 15,
  fiber: 2, servingWeightGrams: null, status: 'approved', isPublished: true, ...overrides,
});

describe('toFoodCategory', () => {
  it('maps a category with its product count', () => {
    expect(toFoodCategory({ key: 'dairy', name: 'Süt ürünleri', productCount: 12 })).toEqual({
      ok: true, value: { key: 'dairy', name: 'Süt ürünleri', productCount: 12 },
    });
  });
});

describe('toRecipeFoodHit', () => {
  it('maps a published recipe as loggable now', () => {
    const result = toRecipeFoodHit(hit());

    expect(result.ok && [result.value.name, result.value.isDraft, result.value.imageUrl]).toEqual(['Menemen', false, 'https://cdn.test/m.jpg']);
  });

  it('marks an unpublished recipe as a draft', () => {
    const result = toRecipeFoodHit(hit({ isPublished: false }));

    expect(result.ok && result.value.isDraft).toBe(true);
  });

  it.each([[null], ['']])('reads an image of %p as no image', (image) => {
    const result = toRecipeFoodHit(hit({ image }));

    expect(result.ok && result.value.imageUrl).toBeNull();
  });

  it('fails on unreadable nutrients, so the search skips the row rather than logging nonsense', () => {
    expect(toRecipeFoodHit(hit({ caloriesPerServing: -5 })).ok).toBe(false);
  });
});
