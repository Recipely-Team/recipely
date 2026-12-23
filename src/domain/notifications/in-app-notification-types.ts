import { NotificationType } from '@domain/notifications/notification-type';

/**
 * The backend's social, import and decision notification types — the ones the app draws as an
 * in-app banner while it is open, so the operating system must not show its own banner as well.
 * Timer and come-back reminder notifications are local and are not in this set.
 *
 * @remarks
 * - **Known gap:** a foreground push whose unread count did not rise (the badge already counted it) shows
 *   neither an OS banner nor an in-app one. Rare; the row is still in the list.
 */
export const InAppNotificationTypes: ReadonlySet<string> = new Set<string>(Object.values(NotificationType));
