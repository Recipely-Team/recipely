import { NotificationType } from '@domain/notifications/notification-type';

export const NotifKind = {
  Comment: NotificationType.Comment,
  Like: NotificationType.Like,
  Favorite: NotificationType.Favorite,
  AiDone: NotificationType.AiDone,
  /** A queued Instagram import finished; the row opens the draft it produced. */
  ImportDone: NotificationType.ImportDone,
  /** A queued import that produced nothing — the server sends it as `import_done` with no draft and no recipe. */
  ImportFailed: 'import_failed',
  ModerationApproved: NotificationType.ModerationApproved,
  ModerationPending: NotificationType.ModerationPending,
  Follow: NotificationType.Follow,
  /** One platform of the user's creator claim was approved. */
  CreatorApproved: NotificationType.CreatorApproved,
  /** One platform of the user's creator claim was rejected. */
  CreatorRejected: NotificationType.CreatorRejected,
  /** A creator the user follows published a recipe; the row leads with their avatar. */
  CreatorRecipe: NotificationType.CreatorRecipe,
  /** Someone added a photo of the user's recipe; the row opens the recipe. */
  CookedPhoto: NotificationType.CookedPhoto,
  Generic: 'generic',
} as const;

// eslint-disable-next-line @typescript-eslint/no-redeclare -- intentional enum-style value + type pairing
export type NotifKind = (typeof NotifKind)[keyof typeof NotifKind];
