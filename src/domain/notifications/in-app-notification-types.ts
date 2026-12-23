import { CreatorNotificationType } from '@domain/notifications/creator-notification-type';
import { ImportNotificationType } from '@domain/notifications/import-notification-type';

/**
 * The backend's social, import and decision notification types — the ones the app draws as an
 * in-app banner while it is open, so the operating system must not show its own banner as well.
 * Timer and come-back reminder notifications are local and are not in this set.
 */
export const InAppNotificationTypes: ReadonlySet<string> = new Set<string>([
  'comment',
  'like',
  'favorite',
  'follow',
  'cooked_photo',
  'creator_recipe',
  'ai_done',
  ImportNotificationType.Done,
  'moderation_approved',
  'moderation_pending',
  CreatorNotificationType.Approved,
  CreatorNotificationType.Rejected,
]);
