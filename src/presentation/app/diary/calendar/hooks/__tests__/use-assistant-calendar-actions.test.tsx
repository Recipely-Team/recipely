import { createStore } from 'zustand/vanilla';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';
import type { ApplicationStores } from '@application/di/application-stores';
import { CalendarDate } from '@domain/diary/calendar/calendar-date';
import { CalendarMonth } from '@domain/diary/calendar/calendar-month';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { DiaryArgError } from '@presentation/base/hooks/assistant/args/diary/diary-arg-error';
import { useAssistantCalendarActions } from '@presentation/app/diary/calendar/hooks/use-assistant-calendar-actions';
import { pinDate } from '@presentation/base/test-support/clock/pin-date';

pinDate();

const today = CalendarDate.today();
const month = CalendarMonth.of(today);

const mount = () => {
  const registry = new AssistantActionRegistry();
  const selectDate = jest.fn(async () => undefined);
  const showMonth = jest.fn();
  renderHookIn(() => useAssistantCalendarActions({ month, diaryMonth: undefined, selected: today, today, showMonth }), {
    assistantActionRegistry: registry,
    diaryStore: createStore(() => ({ selectDate })),
  } as unknown as Partial<ApplicationStores>);
  return { registry, selectDate, showMonth };
};

describe('useAssistantCalendarActions', () => {
  it('describes today, the selected day and the month on the screen line', () => {
    const { registry } = mount();
    const line = registry.screenContext;
    expect(line).toContain(`today=${today.value}`);
    expect(line).toContain(`selected=${today.value}`);
    expect(line).toContain(`month=${month.value}`);
  });

  it('reads the calendar when asked to read the page', () => {
    const { registry } = mount();
    expect(registry.screenReading).toContain('screen=diaryCalendar');
  });

  it('selects the date the user named and shows its month', async () => {
    const { registry, selectDate, showMonth } = mount();
    const result = await registry.run(AssistantAction.SelectDate, 'yesterday');
    const yesterday = today.addDays(-1);
    expect(result).toMatchObject({ ok: true, title: yesterday.value });
    expect((selectDate.mock.calls[0] as unknown as [CalendarDate])[0].value).toBe(yesterday.value);
    expect((showMonth.mock.calls[0] as unknown as [CalendarMonth])[0].value).toBe(CalendarMonth.of(yesterday).value);
  });

  it('refuses a date it cannot read', async () => {
    const { registry, selectDate } = mount();
    await expect(registry.run(AssistantAction.SelectDate, 'someday')).resolves.toMatchObject({ ok: false, error: DiaryArgError.InvalidDate });
    expect(selectDate).not.toHaveBeenCalled();
  });

  it('refuses a missing date', async () => {
    const { registry } = mount();
    await expect(registry.run(AssistantAction.SelectDate)).resolves.toMatchObject({ ok: false, error: DiaryArgError.InvalidDate });
  });

  it('refuses a date in the future', async () => {
    const { registry, showMonth } = mount();
    const next = today.addDays(3).value;
    await expect(registry.run(AssistantAction.SelectDate, next)).resolves.toMatchObject({ ok: false, error: DiaryArgError.FutureDate });
    expect(showMonth).not.toHaveBeenCalled();
  });
});
