import type { NotificationEntity } from '@domain/notifications/notification-entity';

export interface NotificationBannerStore {
  /** The notifications shown as banners right now, newest first. */
  banners: readonly NotificationEntity[];
  /**
   * Takes a page of notifications the feed just read; rows that are unread, unseen this session and
   * newer than the session's start mark become banners (the oldest visible one leaves past the cap).
   */
  offer: (items: readonly NotificationEntity[]) => void;
  /** Removes one banner (it timed out, was swiped away or was tapped). */
  dismiss: (id: string) => void;
  /** Ends the session: no banners, and the backlog rule restarts from now. */
  clear: () => void;
}
