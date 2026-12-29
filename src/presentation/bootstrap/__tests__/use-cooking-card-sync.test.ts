/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
import type { CookingCardStep } from '@domain/cooking/cooking-card-step';

const mockCard = { show: jest.fn(), hide: jest.fn(), onStep: jest.fn() };
jest.mock('@presentation/bootstrap/resolve-cooking-card', () => ({ resolveCookingCard: () => mockCard }));
jest.mock('expo-linking', () => ({ createURL: (path: string) => `recipely://${path}` }));

import { AppState, type AppStateStatus } from 'react-native';
import { act } from 'react-test-renderer';
import { cookingSessionStore } from '@application/recipes/cooking/cooking-session-store';
import { alarmStore } from '@application/timers/alarm-store';
import { timerStore } from '@application/timers/timer-store';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useCookingCardSync } from '@presentation/bootstrap/use-cooking-card-sync';

const PILAF = { recipeId: 'pilaf', recipeName: 'Pilaf', steps: ['Wash', 'Cook'], stepIndex: 0 };
const TIMER = {
  id: 't', recipeId: 'soup', recipeName: 'Soup', durationSeconds: 60, endTimeMs: 99, isPaused: false, remainingMsOnPause: 0, completionNotifIds: [],
};

let appState: AppStateStatus;
let changeAppState: (next: AppStateStatus) => void = () => undefined;

describe('useCookingCardSync', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCard.onStep.mockReturnValue(() => undefined);
    cookingSessionStore.setState({ session: null });
    timerStore.setState({ timers: {}, hydrated: true });
    alarmStore.setState({ alarms: [] });
    appState = 'active';
    Object.defineProperty(AppState, 'currentState', { configurable: true, get: () => appState });
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_, listener) => {
      changeAppState = (next) => {
        appState = next;
        listener(next);
      };
      return { remove: () => undefined } as ReturnType<typeof AppState.addEventListener>;
    });
  });
  afterEach(() => jest.restoreAllMocks());

  it('shows the step in cooking mode in the user’s words and the palette’s colours', () => {
    renderHookIn(() => useCookingCardSync());

    act(() => cookingSessionStore.getState().show(PILAF));

    expect(mockCard.show).toHaveBeenLastCalledWith(
      expect.objectContaining({
        ...PILAF,
        timer: null,
        timerEnds: [],
        link: 'recipely:///cooking/pilaf',
        words: expect.objectContaining({ step: 'Step {n} of {total}', next: 'Next step' }),
        accent: { light: expect.stringMatching(/^#/), onLight: expect.stringMatching(/^#/), dark: expect.stringMatching(/^#/), onDark: expect.stringMatching(/^#/) },
      }),
    );
  });

  it('moves the cooking session with a step taken on the lock screen', () => {
    renderHookIn(() => useCookingCardSync());
    act(() => cookingSessionStore.getState().show(PILAF));
    const onStep = mockCard.onStep.mock.calls[0]![0] as (step: CookingCardStep) => void;

    act(() => onStep({ recipeId: 'pilaf', stepIndex: 1 }));

    expect(cookingSessionStore.getState().session?.stepIndex).toBe(1);
  });

  it('takes the card down when cooking ends and no timer runs', () => {
    cookingSessionStore.setState({ session: PILAF });
    renderHookIn(() => useCookingCardSync());
    expect(mockCard.hide).not.toHaveBeenCalled();

    act(() => cookingSessionStore.getState().close('pilaf'));

    expect(mockCard.hide).toHaveBeenCalledTimes(1);
  });

  it('leaves the card alone when a button on it started the app in the background', () => {
    appState = 'background';
    renderHookIn(() => useCookingCardSync());
    expect(mockCard.hide).not.toHaveBeenCalled();

    act(() => changeAppState('active'));

    expect(mockCard.hide).toHaveBeenCalledTimes(1);
  });

  it('keeps the steps on the card when a button on it started the app while a timer runs', () => {
    appState = 'background';
    timerStore.setState({ timers: { t: TIMER } });

    renderHookIn(() => useCookingCardSync());

    expect(mockCard.show).not.toHaveBeenCalled();
  });

  it('takes the card down from the background once the app has been open: a timer stopped from its notification', () => {
    timerStore.setState({ timers: { t: TIMER } });
    renderHookIn(() => useCookingCardSync());
    act(() => changeAppState('background'));

    act(() => timerStore.setState({ timers: {} }));

    expect(mockCard.hide).toHaveBeenCalledTimes(1);
  });

  it('waits for the saved timers before it decides there is nothing to show', () => {
    timerStore.setState({ hydrated: false });
    renderHookIn(() => useCookingCardSync());
    expect(mockCard.hide).not.toHaveBeenCalled();

    act(() => timerStore.setState({ timers: { t: TIMER }, hydrated: true }));

    expect(mockCard.hide).not.toHaveBeenCalled();
    expect(mockCard.show).toHaveBeenLastCalledWith(expect.objectContaining({ recipeId: 'soup', steps: [], timer: { status: 'running', ms: 99 } }));
  });
});
