import { useEffect, useState } from 'react';
import { Animated, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, durations, iconSizes, spacing, targetSizes } from '@presentation/base/theme';
import { shadows } from '@presentation/base/theme/tokens/effects/shadows';
import { useTranslations } from '@presentation/i18n';
import { AnimationConstants } from '@presentation/base/constants';
import { ValueConstants } from '@core/constants';

export interface NotificationBannerCloseProps {
  /** The card or the stack is hovered or focused: the button fades in (its own focus counts too). */
  isVisible: boolean;
  onPress: () => void;
}

/**
 * The macOS-style close button on a banner's top-left corner; mounted only where a pointer exists (web).
 * It fades in on hover or focus and stays reachable by keyboard while hidden.
 */
export const NotificationBannerClose = ({ isVisible, onPress }: NotificationBannerCloseProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const [opacity] = useState(() => new Animated.Value(ValueConstants.zero));
  const [isSelfFocused, setSelfFocused] = useState(false);
  const isShown = isVisible || isSelfFocused;

  useEffect(() => {
    Animated.timing(opacity, {
      toValue: isShown ? AnimationConstants.progressMax : AnimationConstants.progressMin,
      duration: durations.hover,
      useNativeDriver: true,
    }).start();
  }, [isShown, opacity]);

  return (
    <Animated.View style={[styles.wrap, { opacity }]}>
      <Pressable
        onPress={onPress}
        onFocus={() => setSelfFocused(true)}
        onBlur={() => setSelfFocused(false)}
        accessibilityRole="button"
        accessibilityLabel={t.notifications.bannerDismiss}
        style={[styles.button, shadows.sm, { backgroundColor: colors.surface, borderColor: colors.border }]}
      >
        <Ionicons name="close" size={iconSizes.xs} color={colors.text} />
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: -spacing.sm, start: -spacing.sm },
  button: {
    width: targetSizes.min,
    height: targetSizes.min,
    borderRadius: targetSizes.min / ValueConstants.two,
    borderWidth: borderWidths.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
