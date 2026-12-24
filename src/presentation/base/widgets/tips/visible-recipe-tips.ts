import { ValueConstants } from '@core/constants';

/** The most tips one recipe shows; the AI writes two to five. */
const MAX_VISIBLE_TIPS = 5;

/**
 * The tips a recipe actually shows: blank lines dropped first, then at most five.
 *
 * @remarks
 * - **The heading's count and the card's rows both come from this.** Counting
 *   the raw list would say "Tips · 3" over a card with two rows.
 * - **An empty result means no section at all** — no heading, no card.
 */
export const visibleRecipeTips = (tips: readonly string[] | undefined): readonly string[] =>
  (tips ?? []).filter((tip) => tip.trim().length > ValueConstants.zero).slice(ValueConstants.zero, MAX_VISIBLE_TIPS);
