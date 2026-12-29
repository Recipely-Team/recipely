import type { CookingCardTimerStatusType } from '@domain/cooking/cooking-card-timer-status';

/** The countdown on the cooking card. The phone counts it down itself, so nothing here ticks. */
export interface CookingCardTimer {
  readonly status: CookingCardTimerStatusType;
  /** Running: the moment it ends, in epoch ms. Paused: the ms left. Up: 0. */
  readonly ms: number;
}
