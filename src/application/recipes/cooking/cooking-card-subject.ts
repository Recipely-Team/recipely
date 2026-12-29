import type { CookingSession } from '@application/recipes/cooking/cooking-session';
import type { TimerEntry } from '@application/timers/timer-entry';
import type { CookingCard } from '@domain/cooking/cooking-card';
import type { CookingCardTimer } from '@domain/cooking/cooking-card-timer';
import { CookingCardTimerStatus } from '@domain/cooking/cooking-card-timer-status';
import { ValueConstants } from '@core/constants';

/** What the card is about; the words, the colours and the link are the presentation's. */
type CookingCardSubject = Pick<CookingCard, 'recipeId' | 'recipeName' | 'steps' | 'stepIndex' | 'timer' | 'timerEnds'>;

const timerOf = (entry: TimerEntry, ringing: ReadonlySet<string>): CookingCardTimer => {
  if (ringing.has(entry.id)) return { status: CookingCardTimerStatus.Up, ms: ValueConstants.zero };
  return entry.isPaused
    ? { status: CookingCardTimerStatus.Paused, ms: entry.remainingMsOnPause }
    : { status: CookingCardTimerStatus.Running, ms: entry.endTimeMs };
};

/** Running timers by the moment they end, paused ones after them. */
const firstOf = (timers: readonly TimerEntry[]): TimerEntry | undefined =>
  [...timers].sort((a, b) => Number(a.isPaused) - Number(b.isPaused) || a.endTimeMs - b.endTimeMs)[ValueConstants.zero];

/**
 * Which recipe the one lock-screen card shows, or null for no card.
 *
 * @remarks
 * - **Cooking mode wins**, with that recipe's own timer: the step in hand matters more than a timer elsewhere.
 * - **Otherwise the timer that ends first**, without steps.
 * - **`timerEnds` lists every running timer**, so a card is sent again when a timer it does not show changes.
 */
export const cookingCardSubject = (
  session: CookingSession | null,
  timers: Readonly<Record<string, TimerEntry>>,
  ringing: ReadonlySet<string>,
): CookingCardSubject | null => {
  const all = Object.values(timers);
  const timerEnds = all.filter((entry) => !entry.isPaused).map((entry) => entry.endTimeMs).sort((a, b) => a - b);
  if (session !== null) {
    const own = firstOf(all.filter((entry) => entry.recipeId === session.recipeId));
    return { ...session, timer: own === undefined ? null : timerOf(own, ringing), timerEnds };
  }
  const first = firstOf(all);
  if (first === undefined) return null;
  return {
    recipeId: first.recipeId,
    recipeName: first.recipeName,
    steps: [],
    stepIndex: ValueConstants.zero,
    timer: timerOf(first, ringing),
    timerEnds,
  };
};
