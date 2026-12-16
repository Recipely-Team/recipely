import { withFollowing } from '@domain/user-profile/with-following';
import type { ViewedUserProfile } from '@domain/user-profile/viewed-user-profile';

/** The same viewed profile after the viewer blocks or unblocks it. A block ends the follow; unblocking does not bring it back. */
export const withBlocked = (viewed: ViewedUserProfile, isBlocked: boolean): ViewedUserProfile => ({
  ...(isBlocked ? withFollowing(viewed, false) : viewed),
  isBlockedByMe: isBlocked,
});
