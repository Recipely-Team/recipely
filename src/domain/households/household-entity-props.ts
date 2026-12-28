import type { HouseholdInvite } from '@domain/households/household-invite';
import type { HouseholdMember } from '@domain/households/household-member';

export interface HouseholdEntityProps {
  id: string;
  /** Whoever joined first comes first. */
  members: readonly HouseholdMember[];
  maxMembers: number;
  /** Null once it expired. */
  invite: HouseholdInvite | null;
}
