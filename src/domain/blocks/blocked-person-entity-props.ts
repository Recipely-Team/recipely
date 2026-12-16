export interface BlockedPersonEntityProps {
  /** The blocked user's id. */
  id: string;
  displayName: string;
  photoUrl: string | null;
  blockedAt: Date;
}
