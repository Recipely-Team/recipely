import type { CookingCard } from '@domain/cooking/cooking-card';
import type { CookingCardStep } from '@domain/cooking/cooking-card-step';

/**
 * Port for the cooking card on the lock screen: a Live Activity on iOS, an ongoing
 * notification on Android, nothing on the web.
 *
 * @remarks
 * - **One card.** `show` replaces whatever is there; showing the same card again does nothing.
 * - **Never fails loudly.** A phone that cannot show it (an old iOS, notifications off) shows nothing.
 */
export interface CookingCardInterface {
  show(card: CookingCard): void;

  hide(): void;

  /** Reports each step taken on the card; returns the function that stops listening. */
  onStep(listener: (step: CookingCardStep) => void): () => void;
}
