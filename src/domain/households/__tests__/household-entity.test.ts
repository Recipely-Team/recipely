import { householdOfPeople } from '@domain/households/__fixtures__/household-of-people';
import { formatInviteCode } from '@domain/households/format-invite-code';
import { HouseholdEntity } from '@domain/households/household-entity';

describe('HouseholdEntity', () => {
  it('refuses a household without an id or without anybody in it', () => {
    const member = { userId: 'u1', displayName: 'Cook', photoUrl: null };
    expect(HouseholdEntity.create({ id: ' ', members: [member], maxMembers: 6, invite: null }).ok).toBe(false);
    expect(HouseholdEntity.create({ id: 'h', members: [], maxMembers: 6, invite: null }).ok).toBe(false);
  });

  it('knows who began it, and shares only from the second person on', () => {
    const alone = householdOfPeople(['Cook']);
    expect(alone.isShared()).toBe(false);
    const two = householdOfPeople(['Cook', 'Ada']);
    expect(two.isShared()).toBe(true);
    expect(two.isStarter('u1')).toBe(true);
    expect(two.isStarter('u2')).toBe(false);
  });

  it('is full at its own limit', () => {
    expect(householdOfPeople(['A', 'B', 'C', 'D', 'E']).isFull()).toBe(false);
    expect(householdOfPeople(['A', 'B', 'C', 'D', 'E', 'F']).isFull()).toBe(true);
  });

  it('names who added a line only when it was somebody else it knows', () => {
    const two = householdOfPeople(['Cook', 'Ada']);
    expect(two.addedBy('u2', 'u1')).toBe('Ada');
    expect(two.addedBy('u1', 'u1')).toBeNull();
    expect(two.addedBy('gone', 'u1')).toBeNull();
    expect(two.addedBy(null, 'u1')).toBeNull();
  });

  it('knows its own invite however it is typed', () => {
    const own = householdOfPeople(['Cook']);
    expect(own.isInvitedBy(' k7mp-4qxr ')).toBe(true);
    expect(own.isInvitedBy('AAAA2222')).toBe(false);
    expect(householdOfPeople(['Cook'], null).isInvitedBy('K7MP4QXR')).toBe(false);
  });

  it('spells a code in two groups', () => {
    expect(formatInviteCode('K7MP4QXR')).toBe('K7MP-4QXR');
    expect(formatInviteCode('')).toBe('');
  });
});
