// A person in the household. An invite's preview sends no `userId`: it may have reached a stranger.
export interface HouseholdMemberDto {
  userId?: string;
  displayName: string;
  photoUrl: string | null;
}
