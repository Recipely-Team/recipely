import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { LoggableFood } from '@domain/diary/entry/loggable-food';
import { Servings } from '@domain/diary/entry/servings';
import { MealSlot } from '@domain/diary/meal-slot';
import { foodLogEntryOf } from '@domain/diary/__fixtures__/food-log-entry-of';
import { nutrientsOf } from '@domain/diary/__fixtures__/nutrients-of';

describe('LoggableFood', () => {
  it('builds an entry whose nutrients are the serving times the amount', () => {
    const food = LoggableFood.of({ name: 'Menemen', perServing: nutrientsOf({ calories: 300, protein: 20 }), recipeId: 'r1', imageUrl: null });
    const entry = food.entryFor(CalendarDate.of(2026, 9, 30), MealSlot.Lunch, Servings.one().increment());
    expect(entry.servings).toBe(1.5);
    expect(entry.nutrients.calories).toBe(450);
    expect(entry.nutrients.protein).toBe(30);
    expect(entry.nutrients.fat).toBeNull();
  });

  it('is what an entry is per serving, for the edit sheet', () => {
    const entry = foodLogEntryOf({ servings: 2, nutrients: nutrientsOf({ calories: 600, carbs: 40 }) });
    expect(entry.food().perServing.calories).toBe(300);
    expect(entry.food().perServing.carbs).toBe(20);
  });
});

describe('LoggableFood.quickAdd', () => {
  const serving = nutrientsOf({ calories: 250 });

  it('trims the name and has no recipe behind it', () => {
    const r = LoggableFood.quickAdd('  Simit ', serving);
    expect(r.ok && r.value.name).toBe('Simit');
    expect(r.ok && r.value.isQuickAdd).toBe(true);
  });

  it('refuses a blank or over-long name, and an implausible serving, with the backend keys', () => {
    const blank = LoggableFood.quickAdd('   ', serving);
    const long = LoggableFood.quickAdd('x'.repeat(121), serving);
    const huge = LoggableFood.quickAdd('Simit', nutrientsOf({ calories: 20001 }));
    expect(!blank.ok && blank.failure.messageKey).toBe('errors.validation.food_name_required');
    expect(!long.ok && long.failure.messageKey).toBe('errors.validation.food_name_too_long');
    expect(!huge.ok && huge.failure.messageKey).toBe('errors.validation.nutrient_invalid');
    expect(LoggableFood.quickAdd('x'.repeat(120), serving).ok).toBe(true);
  });

  it('refuses a quick add without calories', () => {
    const r = LoggableFood.quickAdd('Water', nutrientsOf({ calories: 0 }));
    expect(!r.ok && r.failure.messageKey).toBe('errors.validation.nutrient_invalid');
  });
});

describe('LoggableFood.fromRecipe', () => {
  const recipe = { id: 'recipe-1', name: 'Menemen', image: 'https://cdn.example.test/cover.jpg', caloriesPerServing: 350, nutrition: undefined };

  it('takes calories and macros per serving from the recipe', () => {
    const r = LoggableFood.fromRecipe({ ...recipe, nutrition: { protein: 20, carbs: 40, fat: 10, fiber: 6 } });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.perServing.value).toEqual({ calories: 350, protein: 20, carbs: 40, fat: 10, fiber: 6 });
    expect(r.value.recipeId).toBe('recipe-1');
    expect(r.value.imageUrl).toBe('https://cdn.example.test/cover.jpg');
  });

  it('gives a calories-only recipe null macros, treating a reported 0 as absent', () => {
    const r = LoggableFood.fromRecipe({ ...recipe, image: '', nutrition: { protein: 0 } });
    expect(r.ok && r.value.perServing.hasMacros).toBe(false);
    expect(r.ok && r.value.perServing.fiber).toBeNull();
    expect(r.ok && r.value.imageUrl).toBeNull();
  });

  it('refuses a recipe without calories', () => {
    expect(LoggableFood.fromRecipe({ ...recipe, caloriesPerServing: 0 }).ok).toBe(false);
  });
});

describe('LoggableFood.fromRecipe with a figure that cannot be a nutrient', () => {
  it('refuses a recipe whose calories are not a finite number instead of logging nonsense', () => {
    const result = LoggableFood.fromRecipe({ id: 'r1', name: 'Çorba', image: '', caloriesPerServing: Number.POSITIVE_INFINITY, nutrition: undefined });

    expect(result.ok).toBe(false);
  });
});
