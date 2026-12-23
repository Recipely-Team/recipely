import { useEffect } from 'react';
import { usePathname } from 'expo-router';
import { useStore } from 'zustand';
import { ValueConstants } from '@core/constants';
import type { NotificationEntity } from '@domain/notifications/notification-entity';
import { RoutePaths } from '@presentation/base/constants';
import { useStores } from '@presentation/bootstrap/use-stores';
import { useOpenNotificationTarget } from '@presentation/base/widgets/notifications/hooks/use-open-notification-target';
import { NotificationBannerRegion } from '@presentation/base/widgets/notifications/banner/notification-banner-region';

/**
 * Renders the in-app notification banners at the root, beside `ToastHost` and under the alarm.
 *
 * @remarks
 * - **Where:** the region places itself (top right under the web header on wide windows, a deck under the
 *   status bar on phones); this host only decides whether there is one.
 * - **Never on `/notifications`:** the list updates itself there. While that route is open the banner store
 *   is paused — nothing is added and held cards leave — so rows read there never pop up after leaving it.
 *   The bell badge still moves.
 * - **A tap** marks the notification read and opens what a tapped push opens.
 */
export const NotificationBannerHost = (): React.JSX.Element | null => {
  const { notificationBannerStore, notificationsStore } = useStores();
  const banners = useStore(notificationBannerStore, (s) => s.banners);
  const pathname = usePathname();
  const openTarget = useOpenNotificationTarget();
  const isOnList = pathname === RoutePaths.notifications;

  useEffect(() => {
    notificationBannerStore.getState().setPaused(isOnList);
  }, [notificationBannerStore, isOnList]);

  if (isOnList || banners.length === ValueConstants.zero) return null;

  const open = (notification: NotificationEntity): void => {
    void notificationsStore.getState().markOneRead(notification.id);
    const target = notification.target();
    if (target !== null) openTarget(target);
  };

  return <NotificationBannerRegion banners={banners} onDismiss={(id) => notificationBannerStore.getState().dismiss(id)} onOpen={open} />;
};
