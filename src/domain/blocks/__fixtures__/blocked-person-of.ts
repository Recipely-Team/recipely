import { BlockedPersonEntity } from '@domain/blocks/blocked-person-entity';
import type { BlockedPersonEntityProps } from '@domain/blocks/blocked-person-entity-props';

/** A valid blocked person for a test, with only the fields the test is about overridden. */
export const blockedPersonOf = (overrides: Partial<BlockedPersonEntityProps> = {}): BlockedPersonEntity => {
  const created = BlockedPersonEntity.create({ id: 'u-1', displayName: 'Marco R.', photoUrl: null, blockedAt: new Date('2026-12-16T10:00:00.000Z'), ...overrides });
  if (!created.ok) throw new Error(created.failure.message);
  return created.value;
};
