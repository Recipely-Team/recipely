/** The code that lets somebody in, until it expires. */
export interface HouseholdInvite {
  /** Eight characters, no separator; `formatInviteCode` spells it for people. */
  readonly code: string;
  readonly expiresAt: Date;
}
