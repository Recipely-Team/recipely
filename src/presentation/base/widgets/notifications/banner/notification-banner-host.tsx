import { useState } from 'react';
import { LayoutAnimation, StyleSheet, View } from 'react-native';
import { usePathname } from 'expo-router';
import { useStore } from 'zustand';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { durations, layoutSizes, spacing, zIndices } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';
import { ValueConstants } from '@core/constants';
import type { NotificationEntity } from '@domain/notifications/notification-entity';
import { RoutePaths } from '@presentation/base/constants';
import { useLayout } from '@presentation/base/responsive/use-layout';
import { useStores } from '@presentation/bootstrap/use-stores';
import { useOpenNotificationTarget } from '@presentation/base/widgets/notifications/hooks/use-open-notification-target';
import { BannerPlacement } from '@presentation/base/widgets/notifications/model/banner-placement';
import { NotificationBanner } from '@presentation/base/widgets/notifications/banner/notification-banner';
import { NotificationBannerDeck } from '@presentation/base/widgets/notifications/banner/notification-banner-deck';

const ESCAPE_KEY = 'Escape';

/**
 * Renders the in-app notification banners at the root, beside `ToastHost` and under the alarm.
 *
 * @remarks
 * - **Where:** wide windows (`hasTopNavigation`) put a stack top right under the web header; a phone
 *   puts a deck at the top under the status bar. `box-none` lets touches through everywhere but the cards.
 * - **Never on `/notifications`:** the list updates itself there. The bell badge still moves.
 * - **Web region:** a polite `aria-live` region named `bannerRegion`; the pointer over the stack
 *   pauses every card, and `Esc` closes the newest.
 * - **A tap** marks the notification read and opens what a tapped push opens.
 */
export const NotificationBannerHost = (): React.JSX.Element | null => {
  const t = useTranslations();
  const { notificationBannerStore, notificationsStore } = useStores();
  const banners = useStore(notificationBannerStore, (s) => s.banners);
  const { hasTopNavigation } = useLayout();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const openTarget = useOpenNotificationTarget();
  const [isHovered, setHovered] = useState(false);

  if (pathname === RoutePaths.notifications || banners.length === ValueConstants.zero) return null;

  const dismiss = (id: string): void => {
    // The cards below move up instead of jumping.
    if (hasTopNavigation) LayoutAnimation.configureNext({ duration: durations.bannerExit, update: { type: 'easeInEaseOut' } });
    notificationBannerStore.getState().dismiss(id);
  };
  const open = (notification: NotificationEntity): void => {
    void notificationsStore.getState().markOneRead(notification.id);
    const target = notification.target();
    if (target !== null) openTarget(target);
  };
  const newest = banners[ValueConstants.zero];

  return (
    <View
      pointerEvents="box-none"
      role="region"
      aria-label={t.notifications.bannerRegion}
      aria-live="polite"
      style={[
        styles.host,
        hasTopNavigation
          ? { top: layoutSizes.webHeaderHeight + spacing.md, right: spacing.lg + insets.right, width: layoutSizes.maxContentMd }
          : { top: insets.top + spacing.sm, left: spacing.sm, right: spacing.sm, alignItems: 'center' },
      ]}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onKeyDown={(e) => {
        if (e.nativeEvent.key === ESCAPE_KEY && newest !== undefined) dismiss(newest.id);
      }}
    >
      {hasTopNavigation ? (
        <View style={styles.stack}>
          {banners.map((n) => (
            <NotificationBanner
              key={n.id}
              notification={n}
              placement={BannerPlacement.Wide}
              isStackHovered={isHovered}
              onDismiss={dismiss}
              onOpen={open}
            />
          ))}
        </View>
      ) : (
        <View style={styles.phoneColumn}>
          <NotificationBannerDeck banners={banners} isStackHovered={isHovered} onDismiss={dismiss} onOpen={open} />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  host: { position: 'absolute', zIndex: zIndices.notificationBanner },
  stack: { gap: spacing.sm },
  phoneColumn: { width: '100%', maxWidth: layoutSizes.maxContentLg },
});
