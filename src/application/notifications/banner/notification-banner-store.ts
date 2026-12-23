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
 * - **The first offer of a session is a baseline:** its rows are remembered and none is shown, so signing in
 *   (or in again) never turns the unread backlog into banners. No client clock is compared with the server's.
 * - **After the baseline,** a row becomes a banner when it is unread and its id was not offered before.
 * - **At most three, newest first;** a fourth arrival pushes the oldest visible one out. Rows that
 *   never got a banner stay in the list and the badge.
 * - **Paused** while the notifications list is open: rows are remembered but not shown, and held banners leave.
 */
export const configureNotificationBannerStore = (): StoreApi<NotificationBannerStore> =>
  createStore<NotificationBannerStore>((set, get) => {
    const seen = new Set<string>();
    let hasBaseline = false;
    let isPaused = false;

    return {
      banners: [],
      offer: (items) => {
        const fresh = items.filter((n) => {
          const isNew = !seen.has(n.id);
          seen.add(n.id);
          return isNew && !n.read;
        });
        const isBaseline = !hasBaseline;
        hasBaseline = true;
        if (isBaseline || isPaused || fresh.length === ValueConstants.zero) return;
        const merged = [...fresh, ...get().banners].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        set({ banners: merged.slice(ValueConstants.zero, MAX_BANNERS) });
      },
      dismiss: (id) => {
        if (!get().banners.some((n) => n.id === id)) return;
        set({ banners: get().banners.filter((n) => n.id !== id) });
      },
      dismissAll: () => {
        if (get().banners.length === ValueConstants.zero) return;
        set({ banners: [] });
      },
      setPaused: (shouldPause) => {
        isPaused = shouldPause;
        if (shouldPause) get().dismissAll();
      },
      clear: () => {
        seen.clear();
        hasBaseline = false;
        set({ banners: [] });
      },
    };
  });
