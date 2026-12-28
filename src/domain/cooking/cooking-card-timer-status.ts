/** What the timer on the cooking card is doing. */
export const CookingCardTimerStatus = {
  Running: 'running',
  Paused: 'paused',
  Up: 'up',
} as const;

export type CookingCardTimerStatusType = (typeof CookingCardTimerStatus)[keyof typeof CookingCardTimerStatus];
