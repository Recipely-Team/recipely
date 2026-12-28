import type { HouseholdInvite } from '@domain/households/household-invite';
import { HouseholdEntity } from '@domain/households/household-entity';

const INVITE: HouseholdInvite = { code: 'K7MP4QXR', expiresAt: new Date(2027, 0, 4, 12) };

/** A household of these people, `u1` (or `starterId`) the first; six fit, and it has an invite unless told otherwise. */
export const householdOfPeople = (names: readonly string[], invite: HouseholdInvite | null = INVITE, starterId = 'u1'): HouseholdEntity => {
  const created = HouseholdEntity.create({
    id: 'household-1',
    members: names.map((displayName, index) => ({ userId: index === 0 ? starterId : `u${String(index + 1)}`, displayName, photoUrl: null })),
    maxMembers: 6,
    invite,
  });
  if (!created.ok) throw new Error('fixture household invalid');
  return created.value;
};
