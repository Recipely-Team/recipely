import type { NotificationEntity } from '@domain/notifications/notification-entity';

export interface NotificationBannerStore {
  /** The notifications shown as banners right now, newest first. */
  banners: readonly NotificationEntity[];
  /**
   * Takes a page of notifications the feed just read. The first page of a session is only a baseline (remembered,
   * never shown); after it, unread rows not offered before become banners (the oldest visible one leaves past the cap).
   */
  offer: (items: readonly NotificationEntity[]) => void;
  /** Removes one banner (it timed out, was swiped away, was tapped or its row was read). */
  dismiss: (id: string) => void;
  /** Removes every banner (all notifications were marked read). */
  dismissAll: () => void;
  /** While paused (the notifications list is open) nothing becomes a banner and the held ones leave. */
  setPaused: (isPaused: boolean) => void;
  /** Ends the session: no banners, and the next offer is a baseline again. */
  clear: () => void;
}
