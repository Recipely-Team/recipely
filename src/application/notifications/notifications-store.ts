import type { StoreApi } from 'zustand/vanilla';
import { StoreStatus } from '@application/store/store-status';
import { createStore } from 'zustand/vanilla';
import type { NotificationsStore } from '@application/notifications/notifications-store-contract';
import { ValueConstants } from '@core/constants';
import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import { ok } from '@core/result/result-helpers';
import type { Page } from '@domain/common/page';
import type { NotificationEntity } from '@domain/notifications/notification-entity';
import { PagedListLoader } from '@application/store/paging/paged-list-loader';
import { RequestEpoch } from '@application/store/request-epoch';
import type { ListNotificationsUseCase } from '@application/notifications/list/list-notifications-use-case';
import type { MarkAllReadUseCase } from '@application/notifications/read/mark-all-read-use-case';
import type { MarkOneReadUseCase } from '@application/notifications/read/mark-one-read-use-case';
import type { CountUnreadNotificationsUseCase } from '@application/notifications/list/count-unread-notifications-use-case';
import { NotificationInbox } from '@domain/notifications/notification-inbox';

/** The page the banner source reads. */
const FIRST_PAGE = ValueConstants.one;

interface NotificationsStoreDeps {
  listNotifications: ListNotificationsUseCase;
  countUnread: CountUnreadNotificationsUseCase;
  markAllRead: MarkAllReadUseCase;
  markOneRead: MarkOneReadUseCase;
  /**
   * Told about every first page the store reads — the in-app banner's source. A poll that finds nothing unread
   * reports an empty page, so the banner's baseline exists before the first notification arrives.
   */
  onFirstPage?: (items: readonly NotificationEntity[]) => void;
  /** One notification was marked read (the banner showing it should leave). */
  onRead?: (id: string) => void;
  /** Every notification was marked read. */
  onAllRead?: () => void;
}

/**
 * **Notifications store** — the in-memory feed and the app-wide unread badge
 * for the current session.
 *
 * @remarks
 * - **The feed is paged**: `load` reads the first page, `loadMore` the next on
 *   scroll (`PagedListLoader`); every page also refreshes the badge.
 * - **`refreshUnread`** keeps the badge current (the app-wide poller); when the
 *   count moved and the feed is loaded, the feed is re-read too — an open list
 *   showed a higher number over its old rows otherwise.
 * - **A rising count while no feed is loaded** still reads the first page — without touching the feed's
 *   state — so the in-app banner has the new row; every first page read is handed to `onFirstPage`.
 * - **Marks are optimistic** through a `NotificationInbox`; on failure a loaded feed is re-read so the source of truth wins.
 * - **Session guard**: `clear()` resets the loader, the badge epoch and the session epoch, so an
 *   answer in flight at sign-out never writes the old account back or reaches `onFirstPage`.
 */
export const configureNotificationsStore = (
  deps: NotificationsStoreDeps,
): StoreApi<NotificationsStore> =>
  createStore<NotificationsStore>((set, get) => {
    const feed = new PagedListLoader<NotificationEntity>(() => get().state, (state) => set({ state }), (n) => n.id);
    const badge = new RequestEpoch();
    // Only `clear()` moves it: a mark invalidates the badge but the page it raced is still this account's.
    const session = new RequestEpoch();

    const fetchPage = async (page: number): Promise<Result<Page<NotificationEntity>, Failure>> => {
      const isCurrent = badge.start();
      const isSameSession = session.current();
      const result = await deps.listNotifications.execute({ page });
      if (!result.ok) return result;
      if (isCurrent()) set({ unreadCount: result.value.unreadCount });
      if (page === FIRST_PAGE && isSameSession()) deps.onFirstPage?.(result.value.page.items);
      return ok(result.value.page);
    };

    const reread = async (): Promise<void> => {
      if (get().state.status === StoreStatus.Loaded) await feed.refresh(fetchPage);
    };

    /** The loaded rows (none before the first page) with the badge, as one read model. */
    const inbox = (): NotificationInbox => {
      const { state, unreadCount } = get();
      return NotificationInbox.of(state.status === StoreStatus.Loaded ? state.items : [], unreadCount);
    };

    const show = (next: NotificationInbox): void => {
      const state = get().state;
      set(state.status === StoreStatus.Loaded
        ? { state: { ...state, items: next.items }, unreadCount: next.unreadCount }
        : { unreadCount: next.unreadCount });
    };

    return {
      state: { status: StoreStatus.Idle },
      unreadCount: ValueConstants.zero,
      load: () => feed.load(fetchPage),
      loadMore: () => feed.loadMore(),
      refreshUnread: async () => {
        const isCurrent = badge.start();
        const result = await deps.countUnread.execute();
        if (!result.ok || !isCurrent()) return;
        const previous = get().unreadCount;
        set({ unreadCount: result.value });
        if (result.value === ValueConstants.zero) deps.onFirstPage?.([]);
        if (result.value === previous) return;
        if (get().state.status === StoreStatus.Loaded) await reread();
        else if (result.value > previous) await fetchPage(FIRST_PAGE);
      },
      markAllRead: async () => {
        badge.invalidate();
        deps.onAllRead?.();
        const wasLoaded = get().state.status === StoreStatus.Loaded;
        show(inbox().markAllRead());
        const result = await deps.markAllRead.execute();
        if (result.ok) return result;
        if (wasLoaded) await reread();
        else await get().refreshUnread();
        return result;
      },
      markOneRead: async (id: string) => {
        const before = inbox();
        const next = before.markRead(id);
        if (next === before) return;
        // A poll already in flight carries the count from before this mark.
        badge.invalidate();
        deps.onRead?.(id);
        show(next);
        const result = await deps.markOneRead.execute(id);
        if (!result.ok) await reread();
      },
      clear: () => {
        feed.reset();
        badge.invalidate();
        session.invalidate();
        set({ unreadCount: ValueConstants.zero });
      },
    };
  });
