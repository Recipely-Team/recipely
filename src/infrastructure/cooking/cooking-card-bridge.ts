import * as Native from '@/modules/recipely-cooking-card';
import type { CookingCard } from '@domain/cooking/cooking-card';
import type { CookingCardInterface } from '@domain/cooking/cooking-card-interface';
import type { CookingCardStep } from '@domain/cooking/cooking-card-step';

/**
 * Adapts `recipely-cooking-card` (Live Activity on iOS, ongoing notification on Android) to the port.
 *
 * @remarks
 * - **Remembers what is on the lock screen**, steps taken there included, and sends only a change:
 *   echoing a step back would undo a second quick tap on "Next step".
 */
export class CookingCardBridge implements CookingCardInterface {
  private shown: CookingCard | null = null;

  show(card: CookingCard): void {
    if (this.shown !== null && JSON.stringify(this.shown) === JSON.stringify(card)) return;
    this.shown = card;
    Native.show(JSON.stringify(card));
  }

  hide(): void {
    this.shown = null;
    Native.hide();
  }

  onStep(listener: (step: CookingCardStep) => void): () => void {
    return Native.addStepListener((step) => {
      if (this.shown?.recipeId === step.recipeId) this.shown = { ...this.shown, stepIndex: step.stepIndex };
      listener(step);
    });
  }
}
