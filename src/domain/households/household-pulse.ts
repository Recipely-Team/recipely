/** Two texts that change whenever the shared list or plan does; only ever compared, never read. */
export interface HouseholdPulse {
  readonly shopping: string;
  readonly plan: string;
}
