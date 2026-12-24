/** The cook-time tile: shows the minutes, then the countdown, and offers the control that fits the timer's state. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
import type { RecipeTimerState } from '@presentation/base/hooks/timers/recipe-timer-state';

const mockTimer = { current: null as unknown as RecipeTimerState };
jest.mock('@presentation/base/hooks/timers/use-recipe-timer', () => ({ useRecipeTimer: () => mockTimer.current }));

import { TimeCard } from '@presentation/app/recipes/[recipeId]/items/meta/time-card';
import { isLabelDisabled, pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const timerWith = (overrides: Partial<RecipeTimerState> = {}): RecipeTimerState => ({
  isActive: false,
  isPaused: false,
  isDone: false,
  remainingSeconds: 2400,
  start: jest.fn(async () => undefined),
  stop: jest.fn(async () => undefined),
  pause: jest.fn(async () => undefined),
  resume: jest.fn(async () => undefined),
  ...overrides,
});

const mount = (state: RecipeTimerState, minutes = 40): ReturnType<typeof renderComponent> => {
  mockTimer.current = state;
  return renderComponent(<TimeCard label="COOK" minutes={minutes} recipeId="r1" recipeName="Menemen" />);
};

describe('TimeCard', () => {
  it('shows the minutes and a start button while no timer runs', () => {
    const state = timerWith();
    const { root } = mount(state);

    expect(textContent(root)).toContain(`40 ${t().recipes.minutes}`);
    pressByLabel(root, t().timer.start);
    expect(state.start).toHaveBeenCalledTimes(1);
  });

  it('cannot start a timer for a recipe with no cook time', () => {
    const { root } = mount(timerWith(), 0);

    expect(isLabelDisabled(root, t().timer.start)).toBe(true);
  });

  it('shows the countdown while the timer runs and pauses it on tap', () => {
    const state = timerWith({ isActive: true, remainingSeconds: 754 });
    const { root } = mount(state);

    expect(textContent(root)).toContain('12:34');
    pressByLabel(root, t().timer.start);
    expect(state.pause).toHaveBeenCalledTimes(1);
    expect(state.resume).not.toHaveBeenCalled();
  });

  it('resumes a paused timer', () => {
    const state = timerWith({ isActive: true, isPaused: true, remainingSeconds: 300 });
    const { root } = mount(state);

    pressByLabel(root, t().timer.start);

    expect(state.resume).toHaveBeenCalledTimes(1);
    expect(state.pause).not.toHaveBeenCalled();
  });

  it('cancels a running timer from the close button', () => {
    const state = timerWith({ isActive: true });
    const { root } = mount(state);

    pressByLabel(root, t().common.cancel);

    expect(state.stop).toHaveBeenCalledTimes(1);
  });

  it('says Done when the countdown ends and dismisses the timer from its check button', () => {
    const state = timerWith({ isActive: true, isDone: true, remainingSeconds: 0 });
    const { root } = mount(state);

    expect(textContent(root)).toContain(t().timer.done);
    expect(textContent(root)).not.toContain('00:00');
    pressByLabel(root, t().timer.done);
    expect(state.stop).toHaveBeenCalledTimes(1);
  });
});
