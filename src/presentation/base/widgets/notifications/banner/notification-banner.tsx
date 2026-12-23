import { useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { avatarSizes, borderWidths, durations, layoutSizes, radii, spacing } from '@presentation/base/theme';
import { shadows } from '@presentation/base/theme/tokens/effects/shadows';
import { useTranslations } from '@presentation/i18n';
import { CharConstants, ValueConstants } from '@core/constants';
import { isWeb } from '@infrastructure/constants/platform';
import type { NotificationEntity } from '@domain/notifications/notification-entity';
import { SCREEN_READER_DURATION_FACTOR } from '@presentation/base/feedback/toast-model';
import { formatTimeAgo } from '@presentation/base/utils/format-time-ago';
import { useAnnounce } from '@presentation/base/hooks/accessibility/use-announce';
import { useReduceMotion } from '@presentation/base/hooks/accessibility/use-reduce-motion';
import { useScreenReaderEnabled } from '@presentation/base/hooks/accessibility/use-screen-reader-enabled';
import { toNotifItem } from '@presentation/base/widgets/notifications/model/to-notif-item';
import { bannerCopy } from '@presentation/base/widgets/notifications/model/banner-copy';
import type { BannerPlacement } from '@presentation/base/widgets/notifications/model/banner-placement';
import { useBannerTimer } from '@presentation/base/widgets/notifications/hooks/use-banner-timer';
import { useBannerMotion } from '@presentation/base/widgets/notifications/hooks/use-banner-motion';
import { useBannerSwipe } from '@presentation/base/widgets/notifications/hooks/use-banner-swipe';
import { NotificationBannerLeading } from '@presentation/base/widgets/notifications/banner/notification-banner-leading';
import { NotificationBannerText } from '@presentation/base/widgets/notifications/banner/notification-banner-text';
import { NotificationBannerClose } from '@presentation/base/widgets/notifications/banner/notification-banner-close';

export interface NotificationBannerProps {
  notification: NotificationEntity;
  placement: BannerPlacement;
  /** The host pauses every card while the pointer is over the stack. */
  isStackHovered: boolean;
  /** Called when the card has left (timeout, swipe, close, tap). */
  onDismiss: (id: string) => void;
  /** Called on a tap: marks read and navigates. */
  onOpen: (notification: NotificationEntity) => void;
}

const ACTION_ACTIVATE = 'activate';
const ACTION_DISMISS = 'dismiss';

/**
 * One in-app notification banner: slides in, waits `durations.bannerVisible`, slides out.
 *
 * @remarks
 * - **A button that reads as one sentence:** label is title, body and time; the hint says it opens.
 *   Announced politely (`useAnnounce` on iOS, a live region on Android, the host's `aria-live` on web);
 *   focus never moves.
 * - **The clock pauses** while the stack is hovered, the card is pressed, dragged or focused, and
 *   doubles under a screen reader.
 * - **Dismissals:** timeout, swipe (up or sideways), the web close button, the screen reader's
 *   `dismiss` action and its escape gesture, all through one exit animation.
 * - **A tap** opens the notification's target and marks it read, then the card leaves.
 */
export const NotificationBanner = ({ notification, placement, isStackHovered, onDismiss, onOpen }: NotificationBannerProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const insets = useSafeAreaInsets();
  const shouldReduceMotion = useReduceMotion();
  const isScreenReaderOn = useScreenReaderEnabled();
  const motion = useBannerMotion(placement, shouldReduceMotion, insets.top);
  const [isPressed, setPressed] = useState(false);
  const [isFocused, setFocused] = useState(false);

  const item = toNotifItem(notification);
  const copy = bannerCopy(t, item);
  const time = formatTimeAgo(t, notification.createdAt);
  const label = [copy.title, copy.body, copy.commentText, time].filter(Boolean).join(CharConstants.space);
  useAnnounce(t.notifications.bannerAnnounce.replace('{title}', copy.title).replace('{body}', copy.body));

  const leave = (): void => motion.exit(() => onDismiss(notification.id));
  const swipe = useBannerSwipe(layoutSizes.maxContentMd, leave);
  const open = (): void => {
    onOpen(notification);
    leave();
  };

  useBannerTimer(
    isScreenReaderOn ? durations.bannerVisible * SCREEN_READER_DURATION_FACTOR : durations.bannerVisible,
    isStackHovered || isPressed || isFocused || swipe.isDragging,
    leave,
  );

  return (
    <Animated.View style={motion.style} accessibilityLiveRegion="polite" onLayout={(e) => motion.onMeasured(e.nativeEvent.layout.height)}>
      <Animated.View style={swipe.dragStyle} {...swipe.panHandlers}>
        <View>
          <Pressable
            onPress={open}
            onPressIn={() => setPressed(true)}
            onPressOut={() => setPressed(false)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityHint={t.notifications.bannerOpenHint}
            accessibilityActions={[{ name: ACTION_ACTIVATE }, { name: ACTION_DISMISS, label: t.notifications.bannerDismiss }]}
            onAccessibilityAction={(e) => (e.nativeEvent.actionName === ACTION_DISMISS ? leave() : open())}
            onAccessibilityEscape={leave}
            style={[styles.card, shadows.lg, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <NotificationBannerLeading item={item} />
            <NotificationBannerText title={copy.title} time={time} body={copy.body} commentText={copy.commentText} />
          </Pressable>
          {isWeb() ? (
            <NotificationBannerClose isVisible={isStackHovered || isFocused} onPress={leave} />
          ) : null}
        </View>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.md,
    minHeight: avatarSizes.md + spacing.md * ValueConstants.two,
    borderRadius: radii.xl,
    borderWidth: borderWidths.hairline,
  },
});
