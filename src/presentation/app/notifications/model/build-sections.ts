import type { TranslationsType } from '@presentation/i18n';
import { NotificationFilter, type NotificationFilterType } from '@presentation/app/notifications/model/notification-filter';
import type { NotifItem } from '@presentation/base/widgets/notifications/model/notif-item';
import type { SectionData } from '@presentation/app/notifications/model/section-data';
import { Numbers } from '@shared-kernel/core';

/**
 * Groups the visible notifications into today / yesterday / earlier.
 *
 * Empty groups are dropped rather than rendered with a header and nothing
 * under it, which read as a loading state.
 */
export const buildSections = (t: TranslationsType, items: NotifItem[], filter: NotificationFilterType): SectionData[] => {
  const visible = filter === NotificationFilter.Unread ? items.filter((n) => !n.read) : items;
  const today = visible.filter((n) => n.daysAgo === Numbers.zero);
  const yesterday = visible.filter((n) => n.daysAgo === Numbers.one);
  const earlier = visible.filter((n) => n.daysAgo > Numbers.one);
  const sections: SectionData[] = [];
  const labels = t.notifications;
  if (today.length > Numbers.zero) sections.push({ title: labels.today, data: today });
  if (yesterday.length > Numbers.zero) sections.push({ title: labels.yesterday, data: yesterday });
  if (earlier.length > Numbers.zero) sections.push({ title: labels.earlier, data: earlier });
  return sections;
};
