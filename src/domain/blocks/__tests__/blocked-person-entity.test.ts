import { BlockedPersonEntity } from '@domain/blocks/blocked-person-entity';
import { blockedPersonOf } from '@domain/blocks/__fixtures__/blocked-person-of';

describe('BlockedPersonEntity', () => {
  it('returns ValidationFailure when the id is blank', () => {
    const result = BlockedPersonEntity.create({ id: ' ', displayName: 'Marco', photoUrl: null, blockedAt: new Date('2026-06-15T12:00:00.000Z') });

    expect(!result.ok && result.failure.field).toBe('id');
  });

  it('exposes the name and photo of the person blocked', () => {
    const person = blockedPersonOf({ displayName: 'Çağla', photoUrl: 'https://img/c.png' });

    expect(person.displayName).toBe('Çağla');
    expect(person.photoUrl).toBe('https://img/c.png');
  });
});
