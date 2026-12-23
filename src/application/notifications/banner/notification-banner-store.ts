import type { StoreApi } from 'zustand/vanilla';
import { createStore } from 'zustand/vanilla';
import { ValueConstants } from '@core/constants';
import type { NotificationBannerStore } from '@application/notifications/banner/notification-banner-store-contract';

/** The most banners on screen at once. */
const MAX_BANNERS = 3;

/**
 * **Notification banner queue** — which new notifications the app shows as banners.
 *
 * @remarks
 * - **Fed by the notifications store**, with every first page it reads (the store's offer action); the banner never
 *   asks the backend itself.
 * - **New to this session only:** a row becomes a banner when it is unread, its id was not offered
 *   before and it was created after the store started (or was cleared). A cold start therefore never
 *   turns the unread backlog into banners.
 * - **At most three, newest first;** a fourth arrival pushes the oldest visible one out. Rows that
 *   never got a banner stay in the list and the badge.
 * - **`now` is a parameter** so the session mark is testable.
 */
export const configureNotificationBannerStore = (now: () => number = Date.now): StoreApi<NotificationBannerStore> =>
  createStore<NotificationBannerStore>((set, get) => {
    let sessionStart = now();
    const seen = new Set<string>();

    return {
      banners: [],
      offer: (items) => {
        const fresh = items.filter((n) => {
          const isNew = !seen.has(n.id);
          seen.add(n.id);
          return isNew && !n.read && n.createdAt.getTime() > sessionStart;
        });
        if (fresh.length === ValueConstants.zero) return;
        const merged = [...fresh, ...get().banners].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        set({ banners: merged.slice(ValueConstants.zero, MAX_BANNERS) });
      },
      dismiss: (id) => {
        if (!get().banners.some((n) => n.id === id)) return;
        set({ banners: get().banners.filter((n) => n.id !== id) });
      },
      clear: () => {
        seen.clear();
        sessionStart = now();
        set({ banners: [] });
      },
    };
  });
