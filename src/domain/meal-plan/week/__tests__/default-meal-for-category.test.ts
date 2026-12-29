import { defaultMealForCategory } from '@domain/meal-plan/week/default-meal-for-category';
import { RecipeCategory } from '@domain/recipes/taxonomy/recipe-category';
import { MealSlot } from '@domain/diary/meal-slot';

describe('defaultMealForCategory', () => {
  it.each([
    [RecipeCategory.Breakfast, MealSlot.Breakfast],
    [RecipeCategory.Dessert, MealSlot.Snacks],
    [RecipeCategory.Appetizer, MealSlot.Snacks],
    [RecipeCategory.Salad, MealSlot.Lunch],
    [RecipeCategory.Lunch, MealSlot.Lunch],
    [RecipeCategory.Dinner, MealSlot.Dinner],
    [RecipeCategory.Soup, MealSlot.Dinner],
  ])('puts category %s into %s', (category, meal) => {
    expect(defaultMealForCategory(category)).toBe(meal);
  });

  it('puts an unknown or empty category into dinner', () => {
    expect(defaultMealForCategory('')).toBe(MealSlot.Dinner);
    expect(defaultMealForCategory('çorba')).toBe(MealSlot.Dinner);
  });
});
