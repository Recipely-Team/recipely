import { en } from '@presentation/i18n/locales/en';
import { buildSections } from '@presentation/app/notifications/model/build-sections';
import { NotificationFilter } from '@presentation/app/notifications/model/notification-filter';
import type { NotifItem } from '@presentation/base/widgets/notifications/model/notif-item';

const item = (id: string, daysAgo: number, read: boolean): NotifItem =>
  ({ id, kind: 'like', actor: 'Buse', daysAgo, read, target: null }) as unknown as NotifItem;

describe('buildSections', () => {
  it('returns no sections for an empty inbox', () => {
    expect(buildSections(en, [], NotificationFilter.All)).toEqual([]);
  });

  it('groups items into today, yesterday and earlier in that order', () => {
    const sections = buildSections(en, [item('c', 9, true), item('a', 0, true), item('b', 1, true)], NotificationFilter.All);
    expect(sections.map((s) => s.title)).toEqual([en.notifications.today, en.notifications.yesterday, en.notifications.earlier]);
    expect(sections.map((s) => s.data.map((n) => n.id))).toEqual([['a'], ['b'], ['c']]);
  });

  it('drops a group with nothing in it instead of rendering a bare header', () => {
    const sections = buildSections(en, [item('a', 0, true), item('c', 3, true)], NotificationFilter.All);
    expect(sections.map((s) => s.title)).toEqual([en.notifications.today, en.notifications.earlier]);
  });

  it('keeps every item in a group, in the order received', () => {
    const sections = buildSections(en, [item('x', 5, true), item('y', 2, true)], NotificationFilter.All);
    expect(sections[0]?.data.map((n) => n.id)).toEqual(['x', 'y']);
  });

  it('shows only unread items under the unread filter', () => {
    const sections = buildSections(en, [item('a', 0, true), item('b', 0, false), item('c', 4, true)], NotificationFilter.Unread);
    expect(sections).toHaveLength(1);
    expect(sections[0]?.data.map((n) => n.id)).toEqual(['b']);
  });

  it('returns nothing under the unread filter when everything is read', () => {
    expect(buildSections(en, [item('a', 0, true), item('b', 2, true)], NotificationFilter.Unread)).toEqual([]);
  });
});
