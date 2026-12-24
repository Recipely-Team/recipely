/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
interface FakeTimer {
  id: string;
  recipeName: string;
  isPaused: boolean;
}
let mockTimers: Record<string, FakeTimer> = {};
const mockControls = { pauseTimer: jest.fn(async (_id: string) => undefined), resumeTimer: jest.fn(async (_id: string) => undefined), stopTimer: jest.fn(async (_id: string) => undefined) };
jest.mock('@application/timers/timer-store', () => ({ timerStore: { getState: () => ({ timers: mockTimers }) } }));
jest.mock('@presentation/base/timers/timer-controls', () => ({
  pauseTimer: (id: string) => mockControls.pauseTimer(id),
  resumeTimer: (id: string) => mockControls.resumeTimer(id),
  stopTimer: (id: string) => mockControls.stopTimer(id),
}));

import { AssistantAction, type AssistantActionType } from '@domain/assistant/actions/assistant-action-type';
import { AssistantActionError } from '@domain/assistant/actions/assistant-action-error';
import { renderAssistantHook } from '@presentation/base/test-support/render-assistant-hook';
import { useAssistantTimerActions } from '@presentation/base/hooks/assistant/actions/use-assistant-timer-actions';

const timersOf = (...timers: FakeTimer[]): Record<string, FakeTimer> => Object.fromEntries(timers.map((timer) => [timer.id, timer]));
const SOUP: FakeTimer = { id: 't1', recipeName: 'Mercimek Çorbası', isPaused: false };
const CAKE: FakeTimer = { id: 't2', recipeName: 'Kek', isPaused: false };

const run = (action: AssistantActionType, arg?: string) => renderAssistantHook(useAssistantTimerActions).registry.run(action, arg);

describe('useAssistantTimerActions picking the timer', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockTimers = {};
  });

  it.each([[AssistantAction.PauseTimer], [AssistantAction.ResumeTimer], [AssistantAction.StopTimer]])('says there is no timer for %s when none is running', async (action) => {
    await expect(run(action)).resolves.toEqual({ ok: false, error: AssistantActionError.NoTimer });
  });

  it('acts on the only running timer without being told which', async () => {
    mockTimers = timersOf(SOUP);

    await expect(run(AssistantAction.StopTimer)).resolves.toMatchObject({ ok: true, title: 'Mercimek Çorbası' });

    expect(mockControls.stopTimer).toHaveBeenCalledWith('t1');
  });

  describe('with two timers running', () => {
    beforeEach(() => {
      mockTimers = timersOf(SOUP, CAKE);
    });

    it('acts on the one named, ignoring Turkish letter case', async () => {
      await expect(run(AssistantAction.StopTimer, 'KEK')).resolves.toMatchObject({ ok: true, title: 'Kek' });

      expect(mockControls.stopTimer).toHaveBeenCalledWith('t2');
    });

    it('acts on the one by its number', async () => {
      await run(AssistantAction.ResumeTimer, '1');

      expect(mockControls.resumeTimer).toHaveBeenCalledWith('t1');
    });

    it('refuses to guess when it was not told which', async () => {
      await expect(run(AssistantAction.StopTimer)).resolves.toEqual({ ok: false, error: AssistantActionError.NoTimer });

      expect(mockControls.stopTimer).not.toHaveBeenCalled();
    });

    it('refuses a name that matches none', async () => {
      await expect(run(AssistantAction.PauseTimer, 'pasta')).resolves.toEqual({ ok: false, error: AssistantActionError.NoTimer });
    });
  });

  it('answers a pause on an already paused timer without pausing it again', async () => {
    mockTimers = timersOf({ ...SOUP, isPaused: true });

    await expect(run(AssistantAction.PauseTimer)).resolves.toMatchObject({ ok: true, title: 'Mercimek Çorbası' });

    expect(mockControls.pauseTimer).not.toHaveBeenCalled();
  });
});
