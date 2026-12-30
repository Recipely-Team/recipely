import { useState } from 'react';
import { LayoutAnimation, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { durations, layoutSizes, spacing, zIndices } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';
import { ValueConstants } from '@core/constants';
import type { NotificationEntity } from '@domain/notifications/notification-entity';
import { useLayout } from '@presentation/base/responsive/use-layout';
import { BannerPlacement } from '@presentation/base/widgets/notifications/model/banner-placement';
import { NotificationBanner } from '@presentation/base/widgets/notifications/banner/notification-banner';
import { NotificationBannerDeck } from '@presentation/base/widgets/notifications/banner/notification-banner-deck';

const ESCAPE_KEY = 'Escape';

export interface NotificationBannerRegionProps {
  /** Newest first; never empty — the host mounts the region only while there is a card. */
  banners: readonly NotificationEntity[];
  onDismiss: (id: string) => void;
  onOpen: (notification: NotificationEntity) => void;
}

/**
 * The live region that holds the cards: a stack top right on wide windows, a deck at the top on phones.
 *
 * @remarks
 * - **Mounted only while a card exists,** so its hover state dies with the last card: a pointer that was
 *   over the stack when the last card left (close button, tap) never leaves the next one paused.
 * - **Web region:** a polite `aria-live` region named `bannerRegion`; the pointer over the stack pauses
 *   every card, and `Esc` closes the newest. `box-none` lets touches through everywhere but the cards.
 */
export const NotificationBannerRegion = ({ banners, onDismiss, onOpen }: NotificationBannerRegionProps): React.JSX.Element => {
  const t = useTranslations();
  const { hasTopNavigation } = useLayout();
  const insets = useSafeAreaInsets();
  const [isHovered, setHovered] = useState(false);
  const newest = banners[ValueConstants.zero];

  const dismiss = (id: string): void => {
    // The cards below move up instead of jumping.
    if (hasTopNavigation) LayoutAnimation.configureNext({ duration: durations.bannerExit, update: { type: LayoutAnimation.Types.easeInEaseOut } });
    onDismiss(id);
  };

  return (
    <View
      pointerEvents="box-none"
      role="region"
      aria-label={t.notifications.bannerRegion}
      aria-live="polite"
      style={[
        styles.host,
        hasTopNavigation
          // physical: it slides in from this side
          ? { top: layoutSizes.webHeaderHeight + spacing.md, right: spacing.lg + insets.right, width: layoutSizes.maxContentMd }
          : { top: insets.top + spacing.sm, start: spacing.sm, end: spacing.sm, alignItems: 'center' },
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
              onOpen={onOpen}
            />
          ))}
        </View>
      ) : (
        <View style={styles.phoneColumn}>
          <NotificationBannerDeck banners={banners} isStackHovered={isHovered} onDismiss={dismiss} onOpen={onOpen} />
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
