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

/** The first page of a session: read and remembered, never shown. */
const baseline = (store: ReturnType<typeof configureNotificationBannerStore>, ...rows: NotificationEntity[]): void =>
  store.getState().offer(rows);

describe('notification banner store', () => {
  // Regression: a guest who signed in (or signed in again) got up to three banners for old rows, and a skewed
  // clock decided which rows counted as new. The first page after a session starts is only a baseline.
  it('first page after sign-in shows no banners, even for fresh unread rows', () => {
    const store = configureNotificationBannerStore();
    baseline(store, row('a', 5), row('b', 6), row('c', 7));
    expect(ids(store)).toEqual([]);
  });

  it('shows an unread row that arrives after the baseline, whatever its timestamp', () => {
    const store = configureNotificationBannerStore();
    baseline(store, row('old', -3600));
    store.getState().offer([row('skewed', -7200), row('old', -3600)]);
    expect(ids(store)).toEqual(['skewed']);
  });

  it('shows a row once', () => {
    const store = configureNotificationBannerStore();
    baseline(store);
    store.getState().offer([row('a', 5)]);
    store.getState().dismiss('a');
    store.getState().offer([row('a', 5)]);
    expect(ids(store)).toEqual([]);
  });

  it('skips rows that are already read', () => {
    const store = configureNotificationBannerStore();
    baseline(store);
    store.getState().offer([row('a', 5, true)]);
    expect(ids(store)).toEqual([]);
  });

  it('keeps at most three, newest first, dropping the oldest', () => {
    const store = configureNotificationBannerStore();
    baseline(store);
    store.getState().offer([row('a', 1)]);
    store.getState().offer([row('b', 2)]);
    store.getState().offer([row('c', 3)]);
    store.getState().offer([row('d', 4)]);
    expect(ids(store)).toEqual(['d', 'c', 'b']);
  });

  it('dismisses one banner and ignores an unknown id', () => {
    const store = configureNotificationBannerStore();
    baseline(store);
    store.getState().offer([row('a', 1), row('b', 2)]);
    store.getState().dismiss('b');
    store.getState().dismiss('zzz');
    expect(ids(store)).toEqual(['a']);
  });

  it('dismisses every banner at once', () => {
    const store = configureNotificationBannerStore();
    baseline(store);
    store.getState().offer([row('a', 1), row('b', 2)]);
    store.getState().dismissAll();
    expect(ids(store)).toEqual([]);
  });

  it('starts a new baseline when the session is cleared', () => {
    const store = configureNotificationBannerStore();
    baseline(store);
    store.getState().offer([row('a', 1)]);
    store.getState().clear();
    expect(ids(store)).toEqual([]);
    store.getState().offer([row('a', 1), row('b', 20)]);
    expect(ids(store)).toEqual([]);
    store.getState().offer([row('c', 30)]);
    expect(ids(store)).toEqual(['c']);
  });

  // Regression: leaving /notifications let the page's own load() offer rows the user had just read.
  it('adds nothing and drops what it holds while paused, and remembers what was offered', () => {
    const store = configureNotificationBannerStore();
    baseline(store);
    store.getState().offer([row('a', 1)]);
    store.getState().setPaused(true);
    expect(ids(store)).toEqual([]);
    store.getState().offer([row('b', 2)]);
    expect(ids(store)).toEqual([]);
    store.getState().setPaused(false);
    store.getState().offer([row('b', 2), row('c', 3)]);
    expect(ids(store)).toEqual(['c']);
  });
});
