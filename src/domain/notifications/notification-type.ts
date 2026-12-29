import { CreatorNotificationType } from '@domain/notifications/creator-notification-type';
import { ImportNotificationType } from '@domain/notifications/import-notification-type';

/**
 * Every notification type the backend sends — the one vocabulary the list's row kinds and the
 * in-app banner's set are both built from.
 */
export const NotificationType = {
  Comment: 'comment',
  Like: 'like',
  Favorite: 'favorite',
  Follow: 'follow',
  CookedPhoto: 'cooked_photo',
  CreatorRecipe: 'creator_recipe',
  AiDone: 'ai_done',
  ImportDone: ImportNotificationType.Done,
  ModerationApproved: 'moderation_approved',
  ModerationPending: 'moderation_pending',
  CreatorApproved: CreatorNotificationType.Approved,
  CreatorRejected: CreatorNotificationType.Rejected,
} as const;
