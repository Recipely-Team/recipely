import { StyleSheet, View } from 'react-native';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, radii, spacing } from '@presentation/base/theme';
import { shadows } from '@presentation/base/theme/tokens/effects/shadows';
import { Numbers } from '@shared-kernel/core';
import type { NotificationEntity } from '@domain/notifications/notification-entity';
import { BannerPlacement } from '@presentation/base/widgets/notifications/model/banner-placement';
import { NotificationBanner } from '@presentation/base/widgets/notifications/banner/notification-banner';

export interface NotificationBannerDeckProps {
  /** Newest first; the first is the card in front, the rest show as edges beneath it. */
  banners: readonly NotificationEntity[];
  isStackHovered: boolean;
  onDismiss: (id: string) => void;
  onOpen: (notification: NotificationEntity) => void;
}

/**
 * The phone's several-at-once look: the newest banner in front and up to two older ones as 8px edges
 * beneath it, each inset a step more. An older banner becomes the card when the one in front leaves.
 */
export const NotificationBannerDeck = ({ banners, isStackHovered, onDismiss, onOpen }: NotificationBannerDeckProps): React.JSX.Element | null => {
  const colors = useTheme().colors;
  const front = banners[Numbers.zero];
  if (front === undefined) return null;
  const behind = banners.slice(Numbers.one);
  return (
    <View style={{ paddingBottom: behind.length * spacing.sm }}>
      {behind.map((n, i) => (
        <View
          key={n.id}
          style={[
            styles.edge,
            shadows.sm,
            {
              start: spacing.md * (i + Numbers.one),
              end: spacing.md * (i + Numbers.one),
              bottom: spacing.sm * (behind.length - i - Numbers.one),
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        />
      ))}
      <NotificationBanner
        key={front.id}
        notification={front}
        placement={BannerPlacement.Phone}
        isStackHovered={isStackHovered}
        onDismiss={onDismiss}
        onOpen={onOpen}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  edge: {
    position: 'absolute',
    height: spacing.sm * Numbers.two,
    borderWidth: borderWidths.hairline,
    borderBottomStartRadius: radii.lg,
    borderBottomEndRadius: radii.lg,
  },
});
