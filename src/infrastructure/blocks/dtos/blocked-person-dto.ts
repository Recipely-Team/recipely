/** One row of `GET /me/blocks`. */
export interface BlockedPersonDto {
  id: string;
  displayName: string;
  photoUrl: string | null;
  blockedAt: string;
}
