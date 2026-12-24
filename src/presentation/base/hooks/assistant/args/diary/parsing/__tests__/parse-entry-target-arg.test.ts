import { DiaryArgError } from '@presentation/base/hooks/assistant/args/diary/diary-arg-error';
import { MealSlot } from '@domain/diary/meal-slot';
import { parseEntryTargetArg } from '@presentation/base/hooks/assistant/args/diary/parsing/parse-entry-target-arg';

describe('parseEntryTargetArg', () => {
  it('reads a bare name as the entry to find', () => {
    expect(parseEntryTargetArg('  menemen ')).toEqual({ ok: true, value: { name: 'menemen', meal: null, servings: null, toMeal: null } });
  });

  it.each([[undefined], [''], ['   ']])('asks for a name when it was given %p', (arg) => {
    expect(parseEntryTargetArg(arg)).toEqual({ ok: false, error: DiaryArgError.MissingName });
  });

  it('reads a JSON target with its meal, new meal and servings', () => {
    const parsed = parseEntryTargetArg(JSON.stringify({ name: ' Ayran ', meal: 'Breakfast', toMeal: 'snack', servings: '2' }));

    expect(parsed).toEqual({ ok: true, value: { name: 'Ayran', meal: MealSlot.Breakfast, servings: 2, toMeal: MealSlot.Snacks } });
  });

  it('refuses text that starts like JSON but is not', () => {
    expect(parseEntryTargetArg('{oops')).toEqual({ ok: false, error: DiaryArgError.InvalidJson });
  });

  it('asks for a name when the JSON has none', () => {
    expect(parseEntryTargetArg('{"meal":"lunch"}')).toEqual({ ok: false, error: DiaryArgError.MissingName });
  });

  it.each([
    ['an unknown meal', '{"name":"x","meal":"brunch"}'],
    ['an unknown new meal', '{"name":"x","toMeal":"brunch"}'],
  ])('refuses %s', (_label, arg) => {
    expect(parseEntryTargetArg(arg)).toEqual({ ok: false, error: DiaryArgError.InvalidMeal });
  });

  it('refuses servings that are not a number', () => {
    expect(parseEntryTargetArg('{"name":"x","servings":"two"}')).toEqual({ ok: false, error: DiaryArgError.InvalidServings });
  });
});
