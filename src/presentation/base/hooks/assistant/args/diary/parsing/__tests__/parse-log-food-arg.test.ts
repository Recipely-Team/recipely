import { MealSlot } from '@domain/diary/meal-slot';
import { DiaryArgError } from '@presentation/base/hooks/assistant/args/diary/diary-arg-error';
import { parseLogFoodArg } from '@presentation/base/hooks/assistant/args/diary/parsing/parse-log-food-arg';

const NOTHING = { name: null, meal: null, servings: null, date: null, perServing: null };

describe('parseLogFoodArg', () => {
  it.each([[undefined], [''], ['   ']])('means "the open recipe" for an empty argument (%j)', (arg) => {
    expect(parseLogFoodArg(arg)).toEqual({ ok: true, value: NOTHING });
  });

  it('reads a bare name, as models send it, trimmed', () => {
    expect(parseLogFoodArg('  mercimek çorbası ')).toEqual({ ok: true, value: { ...NOTHING, name: 'mercimek çorbası' } });
  });

  it('refuses a JSON object that is broken', () => {
    expect(parseLogFoodArg('{broken')).toEqual({ ok: false, error: DiaryArgError.InvalidJson });
  });

  it('reads a full entry with meal, servings, date and macros', () => {
    const arg = JSON.stringify({ name: ' Pilav ', meal: 'dinner', servings: '1.5', date: '2026-06-15', calories: 210, protein: 4, carbs: '45', fat: 1, fiber: 'many' });

    expect(parseLogFoodArg(arg)).toEqual({
      ok: true,
      value: { name: 'Pilav', meal: MealSlot.Dinner, servings: 1.5, date: '2026-06-15', perServing: { calories: 210, protein: 4, carbs: 45, fat: 1, fiber: null } },
    });
  });

  it('leaves out nutrition entirely when no calories were given, however many macros were', () => {
    const parsed = parseLogFoodArg(JSON.stringify({ name: 'Ayran', protein: 3 }));

    expect(parsed).toEqual({ ok: true, value: { ...NOTHING, name: 'Ayran' } });
  });

  it('ignores a blank or non-text name and a non-text date', () => {
    const parsed = parseLogFoodArg(JSON.stringify({ name: '  ', date: 20260615 }));

    expect(parsed).toEqual({ ok: true, value: NOTHING });
  });

  it('refuses an unknown meal before reading anything else', () => {
    expect(parseLogFoodArg(JSON.stringify({ name: 'Ayran', meal: 'brunch', servings: 'x' }))).toEqual({ ok: false, error: DiaryArgError.InvalidMeal });
  });

  it('refuses servings that are not a number', () => {
    expect(parseLogFoodArg(JSON.stringify({ name: 'Ayran', servings: 'two' }))).toEqual({ ok: false, error: DiaryArgError.InvalidServings });
  });

  it('refuses calories that are not a number', () => {
    expect(parseLogFoodArg(JSON.stringify({ name: 'Ayran', calories: 'lots' }))).toEqual({ ok: false, error: DiaryArgError.InvalidNumber });
  });
});
