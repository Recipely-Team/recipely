import type { NotificationListResult } from '@domain/notifications/notification-list-result';
import type { ListNotificationsUseCase } from '@application/notifications/list/list-notifications-use-case';
import type { CountUnreadNotificationsUseCase } from '@application/notifications/list/count-unread-notifications-use-case';
import { configureNotificationsStore } from '@application/notifications/notifications-store';
import type { MarkAllReadUseCase } from '@application/notifications/read/mark-all-read-use-case';
import type { MarkOneReadUseCase } from '@application/notifications/read/mark-one-read-use-case';
import { StoreStatus } from '@application/store/store-status';
import { NetworkFailure, type Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import { fail, ok } from '@core/result/result-helpers';
import { NotificationEntity } from '@domain/notifications/notification-entity';

const notification = (id: string, read: boolean): NotificationEntity => {
  const result = NotificationEntity.create({
    id, type: 'like', senderId: 's1', senderDisplayName: 'Buse', senderPhotoUrl: null, recipeId: 'r1', recipeTitle: 'Çorba',
    commentId: null, draftId: null, message: null, sourcePlatform: null, sourceHandle: null, read, createdAt: new Date('2026-06-01T12:00:00.000Z'),
  });
  if (!result.ok) throw new Error('invalid notification');
  return result.value;
};

const listing = (items: NotificationEntity[], unreadCount: number): Result<NotificationListResult, Failure> =>
  ok({ page: { items, total: items.length, page: 1, pageSize: 20, hasMore: false }, unreadCount });

const deferred = <T>() => {
  let settle: (value: T) => void = () => undefined;
  const promise = new Promise<T>((resolve) => { settle = resolve; });
  return { promise, settle };
};

const build = () => {
  const list = jest.fn<Promise<Result<NotificationListResult, Failure>>, [unknown]>().mockResolvedValue(listing([], 0));
  const count = jest.fn<Promise<Result<number, Failure>>, []>();
  const markAll = jest.fn<Promise<Result<void, Failure>>, []>().mockResolvedValue(ok(undefined));
  const markOne = jest.fn<Promise<Result<void, Failure>>, [string]>().mockResolvedValue(ok(undefined));
  const onFirstPage = jest.fn();
  const store = configureNotificationsStore({
    listNotifications: { execute: list } as unknown as ListNotificationsUseCase,
    countUnread: { execute: count } as unknown as CountUnreadNotificationsUseCase,
    markAllRead: { execute: markAll } as unknown as MarkAllReadUseCase,
    markOneRead: { execute: markOne } as unknown as MarkOneReadUseCase,
    onFirstPage,
  });
  return { store, list, count, markAll, markOne, onFirstPage };
};

describe('notifications store: the badge poll', () => {
  it('only lowers the badge when no feed is loaded and the count fell', async () => {
    const { store, list, count } = build();
    count.mockResolvedValueOnce(ok(5)).mockResolvedValueOnce(ok(2));
    list.mockResolvedValue(listing([notification('n1', false)], 5));
    await store.getState().refreshUnread();
    list.mockClear();

    await store.getState().refreshUnread();

    expect(store.getState().unreadCount).toBe(2);
    expect(list).not.toHaveBeenCalled();
  });

  it('re-reads a loaded feed when the count moved', async () => {
    const { store, list, count } = build();
    list.mockResolvedValue(listing([notification('n1', false)], 1));
    await store.getState().load();
    count.mockResolvedValue(ok(4));
    list.mockClear();
    list.mockResolvedValue(listing([notification('n2', false), notification('n1', false)], 4));

    await store.getState().refreshUnread();

    expect(list).toHaveBeenCalledTimes(1);
    expect(store.getState().unreadCount).toBe(4);
  });

  it('reads the first page for the banner when the count rose and no feed is loaded', async () => {
    const { store, list, count, onFirstPage } = build();
    count.mockResolvedValue(ok(3));
    list.mockResolvedValue(listing([notification('n1', false)], 3));

    await store.getState().refreshUnread();

    expect(list).toHaveBeenCalledTimes(1);
    expect(onFirstPage).toHaveBeenCalledWith([expect.objectContaining({ id: 'n1' })]);
    expect(store.getState().state.status).toBe(StoreStatus.Idle);
  });

  it('tells the banner there is nothing to show when the count is zero', async () => {
    const { store, count, onFirstPage } = build();
    count.mockResolvedValue(ok(0));

    await store.getState().refreshUnread();

    expect(onFirstPage).toHaveBeenCalledWith([]);
  });

  it('ignores a count that cannot be read', async () => {
    const { store, count } = build();
    count.mockResolvedValue(fail(new NetworkFailure('offline')));

    await store.getState().refreshUnread();

    expect(store.getState().unreadCount).toBe(0);
  });

  it('ignores a count that lands after a newer poll', async () => {
    const { store, list, count } = build();
    const slow = deferred<Result<number, Failure>>();
    count.mockReturnValueOnce(slow.promise).mockResolvedValueOnce(ok(2));
    list.mockResolvedValue(listing([], 2));

    const older = store.getState().refreshUnread();
    await store.getState().refreshUnread();
    slow.settle(ok(9));
    await older;

    expect(store.getState().unreadCount).toBe(2);
  });
});

describe('notifications store: marking read when the server refuses', () => {
  it('re-reads a loaded feed after a refused mark-all', async () => {
    const { store, list, markAll } = build();
    list.mockResolvedValue(listing([notification('n1', false)], 1));
    await store.getState().load();
    markAll.mockResolvedValue(fail(new NetworkFailure('offline')));
    list.mockClear();

    const result = await store.getState().markAllRead();

    expect(result.ok).toBe(false);
    expect(list).toHaveBeenCalledTimes(1);
  });

  it('re-reads the count after a refused mark-all when no feed is loaded', async () => {
    const { store, list, count, markAll } = build();
    markAll.mockResolvedValue(fail(new NetworkFailure('offline')));
    count.mockResolvedValue(ok(2));
    list.mockResolvedValue(listing([], 2));

    await store.getState().markAllRead();

    expect(count).toHaveBeenCalledTimes(1);
    expect(store.getState().unreadCount).toBe(2);
  });

  it('re-reads the feed after a refused mark of one row', async () => {
    const { store, list, markOne } = build();
    list.mockResolvedValue(listing([notification('n1', false)], 1));
    await store.getState().load();
    markOne.mockResolvedValue(fail(new NetworkFailure('offline')));
    list.mockClear();

    await store.getState().markOneRead('n1');

    expect(list).toHaveBeenCalledTimes(1);
  });

  it('does not re-read when the feed was cleared while the mark was on its way', async () => {
    const { store, list, markOne } = build();
    list.mockResolvedValue(listing([notification('n1', false)], 1));
    await store.getState().load();
    const slow = deferred<Result<void, Failure>>();
    markOne.mockReturnValueOnce(slow.promise);
    list.mockClear();

    const marking = store.getState().markOneRead('n1');
    store.getState().clear();
    slow.settle(fail(new NetworkFailure('offline')));
    await marking;

    expect(list).not.toHaveBeenCalled();
  });

  it('does nothing for a row it does not hold', async () => {
    const { store, markOne } = build();

    await store.getState().markOneRead('ghost');

    expect(markOne).not.toHaveBeenCalled();
  });
});

describe('notifications store: the first page and sign-out', () => {
  it('does not hand the banner a first page that lands after sign-out', async () => {
    const { store, list, onFirstPage } = build();
    const slow = deferred<Result<NotificationListResult, Failure>>();
    list.mockReturnValueOnce(slow.promise);

    const loading = store.getState().load();
    store.getState().clear();
    slow.settle(listing([notification('n1', false)], 1));
    await loading;

    expect(onFirstPage).not.toHaveBeenCalled();
    expect(store.getState().unreadCount).toBe(0);
  });

  it('surfaces a failed first page as the feed error', async () => {
    const { store, list } = build();
    list.mockResolvedValue(fail(new NetworkFailure('offline')));

    await store.getState().load();

    expect(store.getState().state.status).toBe(StoreStatus.Error);
  });
});
