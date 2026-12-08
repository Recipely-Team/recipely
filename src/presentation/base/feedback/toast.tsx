import { useCallback, useEffect, useState } from 'react';
import { SEVERITY_ICON } from '@presentation/base/theme/colors/surfaces/severity-icon';
import { Animated, StyleSheet, View } from 'react-native';
import { ReadableText } from '@presentation/base/widgets/text/readable-text';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { useSeveritySurfaces } from '@presentation/base/theme/colors/surfaces/use-severity-surfaces';
import {
  toastBackground,
  TOAST_FOREGROUND,
} from '@presentation/base/theme/colors/surfaces/error-surfaces';

import { shadows } from '@presentation/base/theme/tokens/effects/shadows';
import { spacing, radii, fontSizes, fontWeights, iconSizes, opacities } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';
import {
  ACTION_TOAST_DURATION_MS,
  DEFAULT_TOAST_DURATION_MS,
  SCREEN_READER_DURATION_FACTOR,
  TOAST_MAX_LINES,
} from '@presentation/base/feedback/toast-model';
import { useAnnounce } from '@presentation/base/hooks/accessibility/use-announce';
import { useScreenReaderEnabled } from '@presentation/base/hooks/accessibility/use-screen-reader-enabled';
import type { ToastItem } from '@presentation/base/feedback/toast-item';
import { ValueConstants } from '@core/constants';
import { AnimationConstants } from '@presentation/base/constants';

const ENTER_OFFSET = 16;
const EXIT_DURATION_MS = 160;
const ICON_CHIP_SIZE = 26;
const ICON_CHIP_ALPHA = '26'; // ~15% — tints the chip behind the accent icon.

export interface ToastProps {
  item: ToastItem;
  onDismiss: (id: string) => void;
}

/**
 * A single floating toast pill. Animates in on mount, auto-dismisses after its
 * duration (unless `durationMs` is 0), and animates out before the store drops
 * it. The accent (icon + action) color comes from the severity surface; the
 * pill itself is the fixed dark toast surface in both themes.
 *
 * @remarks
 * - **Spoken on iOS** through `useAnnounce`; the live region covers Android.
 * - **A toast with a button stays ≥ 8 s**, twice as long again under a screen
 *   reader, and a long message gets three lines (WCAG 2.2.1).
 */
export const Toast = ({ item, onDismiss }: ToastProps): React.JSX.Element => {
  const t = useTranslations();
  const { scheme } = useTheme();
  const surfaces = useSeveritySurfaces();
  const accent = surfaces[item.severity].icon;
  const [anim] = useState(() => new Animated.Value(ValueConstants.zero));
  const isScreenReaderOn = useScreenReaderEnabled();
  useAnnounce(item.message);

  const dismiss = useCallback(() => {
    Animated.timing(anim, {
      toValue: ValueConstants.zero,
      duration: EXIT_DURATION_MS,
      useNativeDriver: true,
    }).start(() => onDismiss(item.id));
  }, [anim, item.id, onDismiss]);

  useEffect(() => {
    Animated.spring(anim, {
      toValue: 1,
      useNativeDriver: true,
      friction: 9,
      tension: 80,
    }).start();
    const base = item.durationMs ?? (item.actionLabel !== undefined ? ACTION_TOAST_DURATION_MS : DEFAULT_TOAST_DURATION_MS);
    if (base <= ValueConstants.zero) return;
    const floor = item.actionLabel !== undefined ? Math.max(base, ACTION_TOAST_DURATION_MS) : base;
    const timer = setTimeout(dismiss, isScreenReaderOn ? floor * SCREEN_READER_DURATION_FACTOR : floor);
    return () => clearTimeout(timer);
  }, [anim, item.durationMs, item.actionLabel, isScreenReaderOn, dismiss]);

  const handleAction = useCallback(() => {
    item.onAction?.();
    dismiss();
  }, [item, dismiss]);

  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={[
        styles.toast,
        shadows.lg,
        {
          backgroundColor: toastBackground(scheme),
          opacity: anim,
          transform: [
            {
              translateY: anim.interpolate({
                // Copied: Animated.interpolate takes a mutable `number[]`.
                inputRange: [...AnimationConstants.progressRange],
                outputRange: [ENTER_OFFSET, ValueConstants.zero],
              }),
            },
          ],
        },
      ]}
    >
      <View style={[styles.iconChip, { backgroundColor: accent + ICON_CHIP_ALPHA }]}>
        <Ionicons name={SEVERITY_ICON[item.severity]} size={iconSizes.md} color={accent} />
      </View>
      <ReadableText numberOfLines={TOAST_MAX_LINES} style={[styles.message, { color: TOAST_FOREGROUND }]}>
        {item.message}
      </ReadableText>
      {item.actionLabel !== undefined ? (
        <Pressable
          onPress={handleAction}
          hitSlop={spacing.sm}
          accessibilityRole="button"
          accessibilityLabel={item.actionLabel}
        >
          <ReadableText style={[styles.action, { color: accent }]}>{item.actionLabel}</ReadableText>
        </Pressable>
      ) : (
        <Pressable
          onPress={dismiss}
          hitSlop={spacing.sm}
          accessibilityRole="button"
          accessibilityLabel={t.errors.dismiss}
        >
          <Ionicons name="close" size={iconSizes.md} color={TOAST_FOREGROUND} style={styles.close} />
        </Pressable>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm2,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.lg,
    width: '100%',
  },
  iconChip: {
    width: ICON_CHIP_SIZE,
    height: ICON_CHIP_SIZE,
    borderRadius: ICON_CHIP_SIZE / ValueConstants.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    flex: ValueConstants.one,
    fontSize: fontSizes.caption,
    fontWeight: fontWeights.semibold,
  },
  action: {
    fontSize: fontSizes.caption,
    fontWeight: fontWeights.bold,
  },
  close: {
    opacity: opacities.pressedStrong,
  },
});
