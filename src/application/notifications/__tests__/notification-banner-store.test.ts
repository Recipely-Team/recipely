import { configureNotificationBannerStore } from '@application/notifications/banner/notification-banner-store';
import { NotificationEntity } from '@domain/notifications/notification-entity';

const START = Date.parse('2026-06-01T12:00:00.000Z');
const SECOND = 1000;

const row = (id: string, offsetSeconds: number, read = false): NotificationEntity => {
  const result = NotificationEntity.create({
    id,
    type: 'like',
    senderId: 's',
    senderDisplayName: 'Buse',
    senderPhotoUrl: null,
    recipeId: 'r',
    recipeTitle: 'Panna Cotta',
    commentId: null,
    draftId: null,
    message: null,
    sourcePlatform: null,
    sourceHandle: null,
    read,
    createdAt: new Date(START + offsetSeconds * SECOND),
  });
  if (!result.ok) throw new Error('Test setup expected a valid Notification');
  return result.value;
};

const ids = (store: ReturnType<typeof configureNotificationBannerStore>): string[] =>
  store.getState().banners.map((n) => n.id);

describe('notification banner store', () => {
  it('does not turn the backlog from before the session into banners', () => {
    const store = configureNotificationBannerStore(() => START);
    store.getState().offer([row('old', -60), row('older', -3600)]);
    expect(ids(store)).toEqual([]);
  });

  it('shows an unread row created after the session start, once', () => {
    const store = configureNotificationBannerStore(() => START);
    store.getState().offer([row('a', 5)]);
    store.getState().dismiss('a');
    store.getState().offer([row('a', 5)]);
    expect(ids(store)).toEqual([]);
  });

  it('skips rows that are already read', () => {
    const store = configureNotificationBannerStore(() => START);
    store.getState().offer([row('a', 5, true)]);
    expect(ids(store)).toEqual([]);
  });

  it('keeps at most three, newest first, dropping the oldest', () => {
    const store = configureNotificationBannerStore(() => START);
    store.getState().offer([row('a', 1)]);
    store.getState().offer([row('b', 2)]);
    store.getState().offer([row('c', 3)]);
    store.getState().offer([row('d', 4)]);
    expect(ids(store)).toEqual(['d', 'c', 'b']);
  });

  it('dismisses one banner and ignores an unknown id', () => {
    const store = configureNotificationBannerStore(() => START);
    store.getState().offer([row('a', 1), row('b', 2)]);
    store.getState().dismiss('b');
    store.getState().dismiss('zzz');
    expect(ids(store)).toEqual(['a']);
  });

  it('restarts the backlog rule from now when the session is cleared', () => {
    let clock = START;
    const store = configureNotificationBannerStore(() => clock);
    store.getState().offer([row('a', 1)]);
    clock = START + 10 * SECOND;
    store.getState().clear();
    expect(ids(store)).toEqual([]);
    store.getState().offer([row('a', 1), row('b', 20)]);
    expect(ids(store)).toEqual(['b']);
  });
});
