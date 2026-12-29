import { NutritionBasis } from '@domain/recipes/nutrition/nutrition-basis';
import type { NutritionReading } from '@domain/recipes/nutrition/nutrition-reading';
import { en } from '@presentation/i18n/locales/en';
import { ShareCardLayout } from '@presentation/app/recipes/[recipeId]/model/share/share-card-layout';
import { shareCardNameTier } from '@presentation/app/recipes/[recipeId]/model/share/share-card-name-tier';
import { calorieCaption } from '@presentation/app/recipes/[recipeId]/model/nutrition/calorie-caption';

const reading = (over: Partial<NutritionReading> = {}): NutritionReading =>
  ({ basis: NutritionBasis.PerServing, servingWeightGrams: undefined, calories: 300, caloriesPerServing: 300, servings: 4, totalCalories: 1200, macros: [], ...over }) as NutritionReading;

describe('shareCardNameTier', () => {
  it('gives a short name the biggest type', () => {
    expect(shareCardNameTier('Menemen')).toBe(ShareCardLayout.nameTiers[0]);
  });

  it('steps down at the first tier\'s limit, inclusive', () => {
    expect(shareCardNameTier('x'.repeat(20))).toBe(ShareCardLayout.nameTiers[0]);
    expect(shareCardNameTier('x'.repeat(21))).toBe(ShareCardLayout.nameTiers[1]);
  });

  it('gives a very long name the smallest type', () => {
    expect(shareCardNameTier('x'.repeat(200))).toBe(ShareCardLayout.longNameTier);
  });
});

describe('calorieCaption', () => {
  it('has no caption when the recipe reports no calories', () => {
    expect(calorieCaption(en, reading({ caloriesPerServing: undefined }), 'en')).toBeUndefined();
  });

  it('shows the serving weight with the calories for a recipe scaled to 100 g', () => {
    const caption = calorieCaption(en, reading({ basis: NutritionBasis.Per100g, servingWeightGrams: 250, caloriesPerServing: 480 }), 'en');
    expect(caption).toContain('250');
    expect(caption).toContain('480');
  });

  it('shows servings, calories per serving and the total for a per-serving recipe', () => {
    const caption = calorieCaption(en, reading(), 'en');
    expect(caption).toContain('4');
    expect(caption).toContain('300');
    expect(caption).toContain('1,200');
  });

  it('computes nothing extra when the total is unknown, falling back to the per-serving figure', () => {
    const caption = calorieCaption(en, reading({ totalCalories: undefined }), 'en');
    expect(caption).not.toContain('undefined');
    expect(caption).toContain('300');
  });

  it('uses the per-serving caption for a per-100 g recipe whose serving weight is unknown', () => {
    const caption = calorieCaption(en, reading({ basis: NutritionBasis.Per100g, servingWeightGrams: undefined }), 'en');
    expect(caption).toContain('1,200');
  });
});
