import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { DiaryDay } from '@domain/diary/day/diary-day';
import { MealSlot } from '@domain/diary/meal-slot';
import { NutritionGoals } from '@domain/diary/nutrition/nutrition-goals';
import { foodLogEntryOf } from '@domain/diary/__fixtures__/food-log-entry-of';
import type { ApplicationStores } from '@application/di/application-stores';
import { DiaryArgError } from '@presentation/base/hooks/assistant/args/diary/diary-arg-error';
import { failureReason } from '@presentation/base/hooks/assistant/args/diary/failure-reason';
import { renderAssistantHook } from '@presentation/base/test-support/render-assistant-hook';
import { useAssistantDiaryEntryActions } from '@presentation/app/diary/hooks/use-assistant-diary-entry-actions';
import { pinClock } from '@core/__fixtures__/pin-clock';

const NOW = new Date(2026, 5, 15, 12);

beforeEach(() => {
  pinClock(NOW);
});

afterEach(() => {
  jest.useRealTimers();
});


const today = CalendarDate.of(2026, 6, 15);
const MENEMEN = foodLogEntryOf({ id: 'e1', name: 'Menemen', date: today, meal: MealSlot.Breakfast, servings: 1 });
const SADE = foodLogEntryOf({ id: 'e4', name: 'Menemen sade', date: today, meal: MealSlot.Breakfast, servings: 1 });
const OMLET = foodLogEntryOf({ id: 'e2', name: 'Menemen omleti', date: today, meal: MealSlot.Lunch, servings: 1 });
const SOUP = foodLogEntryOf({ id: 'e3', name: 'Mercimek', date: today, meal: MealSlot.Dinner, servings: 1 });
const offline = new NetworkFailure('offline');

const mount = (entries = [MENEMEN, SOUP], hasDay = true) => {
  const deleteEntry = jest.fn(async () => ok(undefined) as unknown);
  const updateEntry = jest.fn(async () => ok(MENEMEN) as unknown);
  const day = DiaryDay.of({ date: today, entries, waterGlasses: 0, goals: NutritionGoals.defaults() });
  const diaryStore = createStore(() => ({ selectedDate: today, days: hasDay ? { [today.value]: day } : {}, deleteEntry, updateEntry }));
  const handle = renderAssistantHook(useAssistantDiaryEntryActions, { diaryStore } as unknown as Partial<ApplicationStores>);
  const run = (action: string, arg?: string) => act(async () => handle.registry.run(action, arg));
  return { ...handle, run, deleteEntry, updateEntry };
};

describe('useAssistantDiaryEntryActions failure paths', () => {
  describe.each([[AssistantAction.RemoveFood], [AssistantAction.ChangeFood]])('%s', (action) => {
    it('asks which entry when no name was given', async () => {
      const { run } = mount();

      expect(await run(action)).toMatchObject({ ok: false, error: DiaryArgError.MissingName });
    });

    it('refuses broken JSON', async () => {
      const { run, deleteEntry, updateEntry } = mount();

      expect(await run(action, '{"name": ')).toMatchObject({ ok: false });
      expect(deleteEntry).not.toHaveBeenCalled();
      expect(updateEntry).not.toHaveBeenCalled();
    });

    it('is not ready while the selected day has not loaded', async () => {
      const { run } = mount([MENEMEN], false);

      expect(await run(action, 'menemen')).toMatchObject({ ok: false, error: 'not_ready' });
    });

    it('lists the day entries when none matches, so the model can retry with the right word', async () => {
      const { run } = mount();

      const result = await run(action, 'baklava');

      expect(result).toMatchObject({ ok: false, error: 'not_found', summary: expect.stringContaining('Mercimek') });
    });

    it('says the day is empty when there is nothing to find', async () => {
      const { run } = mount([]);

      expect(await run(action, 'menemen')).toMatchObject({ ok: false, error: 'not_found', summary: 'no entries on this day' });
    });

    it('asks which one when the name matches several entries, and changes none', async () => {
      const { run, deleteEntry, updateEntry } = mount([SADE, OMLET]);

      const result = await run(action, 'menemen');

      expect(result).toMatchObject({ ok: false, error: DiaryArgError.AmbiguousEntry, summary: expect.stringContaining('Menemen omleti') });
      expect(deleteEntry).not.toHaveBeenCalled();
      expect(updateEntry).not.toHaveBeenCalled();
    });

    it('picks the right one when the meal tells two entries apart', async () => {
      const { run, deleteEntry, updateEntry } = mount([SADE, OMLET]);

      const result = await run(action, JSON.stringify({ name: 'menemen', meal: 'lunch', servings: 3 }));

      expect(result).toMatchObject({ ok: true });
      expect(deleteEntry.mock.calls.length + updateEntry.mock.calls.length).toBe(1);
    });
  });

  it('reports why the entry could not be removed', async () => {
    const { run, deleteEntry } = mount();
    deleteEntry.mockResolvedValue(fail(offline));

    expect(await run(AssistantAction.RemoveFood, 'menemen')).toMatchObject({ ok: false, error: failureReason(offline) });
  });

  it('removes the entry and says what went', async () => {
    const { run, deleteEntry } = mount();

    const result = await run(AssistantAction.RemoveFood, 'mercimek');

    expect(deleteEntry).toHaveBeenCalledWith(SOUP);
    expect(result).toMatchObject({ ok: true, summary: expect.stringContaining('removed Mercimek from dinner') });
  });

  describe('changeFood', () => {
    it.each([[0], [-2]])('refuses %p servings', async (servings) => {
      const { run, updateEntry } = mount();

      expect(await run(AssistantAction.ChangeFood, JSON.stringify({ name: 'menemen', servings }))).toMatchObject({ ok: false, error: DiaryArgError.InvalidServings });
      expect(updateEntry).not.toHaveBeenCalled();
    });

    it('says there is nothing to change when the servings and the meal are what they already were', async () => {
      const { run, updateEntry } = mount();

      expect(await run(AssistantAction.ChangeFood, JSON.stringify({ name: 'menemen', servings: 1, toMeal: 'breakfast' }))).toMatchObject({ ok: false, error: DiaryArgError.NothingToChange });
      expect(updateEntry).not.toHaveBeenCalled();
    });

    it('moves an entry to another meal and keeps its servings', async () => {
      const { run, updateEntry } = mount();

      await run(AssistantAction.ChangeFood, JSON.stringify({ name: 'menemen', toMeal: 'dinner' }));

      expect(updateEntry).toHaveBeenCalledWith(MENEMEN, { meal: MealSlot.Dinner });
    });

    it('changes the servings and reads the new total back', async () => {
      const { run, updateEntry } = mount();

      const result = await run(AssistantAction.ChangeFood, JSON.stringify({ name: 'menemen', servings: 2 }));

      expect(updateEntry).toHaveBeenCalledWith(MENEMEN, { servings: 2 });
      expect(result).toMatchObject({ ok: true, summary: expect.stringContaining('Menemen is now') });
    });

    it('reports why the entry could not be changed', async () => {
      const { run, updateEntry } = mount();
      updateEntry.mockResolvedValue(fail(offline));

      expect(await run(AssistantAction.ChangeFood, JSON.stringify({ name: 'menemen', servings: 2 }))).toMatchObject({ ok: false, error: failureReason(offline) });
    });
  });
});
