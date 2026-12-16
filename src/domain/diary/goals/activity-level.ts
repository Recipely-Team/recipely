/** How much someone moves in a normal week. */
export const ActivityLevel = {
  /** Desk work, little exercise. */
  Sitting: 'sitting',
  /** Exercise one to three days a week. */
  Light: 'light',
  /** Exercise three to five days a week. */
  Moderate: 'moderate',
  /** Hard exercise most days, or a physical job. */
  Very: 'very',
} as const;

export type ActivityLevelType = (typeof ActivityLevel)[keyof typeof ActivityLevel];
