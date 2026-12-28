import type { CookingCardInterface } from '@domain/cooking/cooking-card-interface';

/** A browser has no lock screen to put a card on. */
export class CookingCardBridge implements CookingCardInterface {
  show(): void {}

  hide(): void {}

  onStep(): () => void {
    return () => undefined;
  }
}
