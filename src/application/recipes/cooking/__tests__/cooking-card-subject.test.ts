import { cookingCardSubject } from '@application/recipes/cooking/cooking-card-subject';
import type { CookingSession } from '@application/recipes/cooking/cooking-session';
import type { TimerEntry } from '@application/timers/timer-entry';
import { CookingCardTimerStatus } from '@domain/cooking/cooking-card-timer-status';

const timer = (id: string, recipeId: string, overrides: Partial<TimerEntry> = {}): TimerEntry => ({
  id,
  recipeId,
  recipeName: `Recipe ${recipeId}`,
  durationSeconds: 600,
  endTimeMs: 10_000,
  isPaused: false,
  remainingMsOnPause: 0,
  completionNotifIds: [],
  ...overrides,
});
const byId = (...timers: TimerEntry[]): Record<string, TimerEntry> => Object.fromEntries(timers.map((t) => [t.id, t]));
const PILAF: CookingSession = { recipeId: 'pilaf', recipeName: 'Pilaf', steps: ['Wash', 'Cook'], stepIndex: 1 };
const NONE = new Set<string>();

describe('cookingCardSubject', () => {
  it('is nothing with no cooking mode and no timer', () => {
    expect(cookingCardSubject(null, {}, NONE)).toBeNull();
  });

  it('is the step in cooking mode, with no timer of another recipe', () => {
    expect(cookingCardSubject(PILAF, byId(timer('a', 'soup')), NONE)).toEqual({ ...PILAF, timer: null, timerEnds: [10_000] });
  });

  it("changes with another recipe's timer, whose alert the card must wake for", () => {
    const running = byId(timer('b', 'soup', { endTimeMs: 20_000 }), timer('a', 'rice', { endTimeMs: 5_000 }));
    const paused = byId(timer('b', 'soup', { endTimeMs: 20_000 }), timer('a', 'rice', { isPaused: true }));

    expect(cookingCardSubject(PILAF, running, NONE)?.timerEnds).toEqual([5_000, 20_000]);
    expect(cookingCardSubject(PILAF, paused, NONE)?.timerEnds).toEqual([20_000]);
    expect(cookingCardSubject(PILAF, {}, NONE)?.timerEnds).toEqual([]);
  });

  it('carries the timer of the recipe being cooked', () => {
    const card = cookingCardSubject(PILAF, byId(timer('a', 'soup', { endTimeMs: 1 }), timer('b', 'pilaf')), NONE);

    expect(card?.timer).toEqual({ status: CookingCardTimerStatus.Running, ms: 10_000 });
  });

  it('is the timer that ends first outside cooking mode, a paused one last', () => {
    const timers = byId(
      timer('paused', 'cake', { isPaused: true, endTimeMs: 1, remainingMsOnPause: 5_000 }),
      timer('late', 'soup', { endTimeMs: 30_000 }),
      timer('soon', 'rice', { endTimeMs: 20_000 }),
    );

    expect(cookingCardSubject(null, timers, NONE)).toEqual({
      recipeId: 'rice',
      recipeName: 'Recipe rice',
      steps: [],
      stepIndex: 0,
      timer: { status: CookingCardTimerStatus.Running, ms: 20_000 },
      timerEnds: [20_000, 30_000],
    });
  });

  it('shows what is left on a paused timer, and a ringing one as up', () => {
    const paused = byId(timer('a', 'soup', { isPaused: true, remainingMsOnPause: 5_000 }));

    expect(cookingCardSubject(null, paused, NONE)?.timer).toEqual({ status: CookingCardTimerStatus.Paused, ms: 5_000 });
    expect(cookingCardSubject(null, byId(timer('a', 'soup')), new Set(['a']))?.timer).toEqual({ status: CookingCardTimerStatus.Up, ms: 0 });
  });
});
