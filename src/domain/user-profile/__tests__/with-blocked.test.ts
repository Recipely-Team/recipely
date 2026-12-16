import { UserProfileEntity } from '@domain/user-profile/user-profile-entity';
import { withBlocked } from '@domain/user-profile/with-blocked';

const profile = (() => {
  const made = UserProfileEntity.create({
    id: 'u-1',
    displayName: 'Ada',
    bio: null,
    photoUrl: null,
    recipeCount: 0,
    totalLikes: 0,
    totalViews: 0,
    joinedAt: new Date('2026-01-01T00:00:00.000Z'),
    creatorTags: [],
  });
  if (!made.ok) throw new Error('fixture profile invalid');
  return made.value;
})();

describe('withBlocked', () => {
  it('ends the follow, and unblocking does not bring it back', () => {
    const blocked = withBlocked({ profile, followerCount: 5, isFollowedByMe: true, isBlockedByMe: false }, true);
    expect(blocked).toMatchObject({ isBlockedByMe: true, isFollowedByMe: false, followerCount: 4 });
    expect(withBlocked(blocked, false)).toMatchObject({ isBlockedByMe: false, isFollowedByMe: false, followerCount: 4 });
  });
});
