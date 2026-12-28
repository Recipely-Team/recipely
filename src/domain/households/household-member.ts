/** One person in the viewer's household. */
export interface HouseholdMember {
  readonly userId: string;
  readonly displayName: string;
  readonly photoUrl: string | null;
}
