import { CreatorNotificationType } from '@domain/notifications/creator-notification-type';
import { ImportNotificationType } from '@domain/notifications/import-notification-type';

export const NotifKind = {
  Comment: 'comment',
  Like: 'like',
  Favorite: 'favorite',
  AiDone: 'ai_done',
  /** A queued Instagram import finished; the row opens the draft it produced. */
  ImportDone: ImportNotificationType.Done,
  /** A queued import that produced nothing — the server sends it as `import_done` with no draft and no recipe. */
  ImportFailed: 'import_failed',
  ModerationApproved: 'moderation_approved',
  ModerationPending: 'moderation_pending',
  Follow: 'follow',
  /** One platform of the user's creator claim was approved. */
  CreatorApproved: CreatorNotificationType.Approved,
  /** One platform of the user's creator claim was rejected. */
  CreatorRejected: CreatorNotificationType.Rejected,
  /** A creator the user follows published a recipe; the row leads with their avatar. */
  CreatorRecipe: 'creator_recipe',
  /** Someone added a photo of the user's recipe; the row opens the recipe. */
  CookedPhoto: 'cooked_photo',
  Generic: 'generic',
} as const;

// eslint-disable-next-line @typescript-eslint/no-redeclare -- intentional enum-style value + type pairing
export type NotifKind = (typeof NotifKind)[keyof typeof NotifKind];
