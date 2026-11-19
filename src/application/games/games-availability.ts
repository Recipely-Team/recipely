/** Whether the Games hub may be offered: not asked yet, on, or off (rule 23g, flag `games`). */
export const GamesAvailability = {
  Unknown: 'unknown',
  On: 'on',
  Off: 'off',
} as const;

export type GamesAvailabilityType = (typeof GamesAvailability)[keyof typeof GamesAvailability];
