import { MealSlot } from '@domain/diary/meal-slot';
import { DiaryArgError } from '@presentation/base/hooks/assistant/args/diary/diary-arg-error';
import { parseMealArg } from '@presentation/base/hooks/assistant/args/diary/parsing/parse-meal-arg';

describe('parseMealArg', () => {
  it.each([[undefined], [null]])('treats an absent meal (%s) as "let the caller choose"', (value) => {
    expect(parseMealArg(value)).toEqual({ ok: true, value: null });
  });

  it('reads a slot name whatever its case', () => {
    expect(parseMealArg('LUNCH')).toEqual({ ok: true, value: MealSlot.Lunch });
  });

  it('reads the singular "snack" the model likes as the snacks slot', () => {
    expect(parseMealArg('Snack')).toEqual({ ok: true, value: MealSlot.Snacks });
  });

  it('refuses a meal the diary does not have', () => {
    expect(parseMealArg('brunch')).toEqual({ ok: false, error: DiaryArgError.InvalidMeal });
  });

  it('refuses a meal that is not text', () => {
    expect(parseMealArg(3)).toEqual({ ok: false, error: DiaryArgError.InvalidMeal });
  });
});
