import { type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import Ionicons from '@expo/vector-icons/Ionicons';
import { DirectionalIcon } from '@presentation/base/widgets/direction/directional-icon';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { spacing, controlSizes, iconSizes, opacities } from '@presentation/base/theme';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { ValueConstants } from '@core/constants';

export interface SettingsRowProps {
  icon: string;
  label: string;
  rightElement?: ReactNode;
  onPress?: () => void;
  destructive?: boolean;
  showChevron?: boolean;
}

export const SettingsRow = ({
  icon,
  label,
  rightElement,
  onPress,
  destructive = false,
  showChevron,
}: SettingsRowProps): React.JSX.Element => {
  const colors = useTheme().colors;
  const iconColor = destructive ? colors.danger : colors.primary;
  const isChevronVisible = showChevron ?? (onPress !== undefined);

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress !== undefined ? 'button' : 'text'}
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: colors.cardBackground,
          opacity: pressed && onPress ? opacities.pressedStrong : opacities.full,
        },
      ]}
    >
      <Ionicons
        name={icon as keyof typeof Ionicons.glyphMap}
        size={iconSizes.xxl}
        color={iconColor}
      />
      <ThemedText
        variant="body"
        style={[styles.label, destructive ? { color: colors.danger } : undefined]}
      >
        {label}
      </ThemedText>
      {rightElement}
      {isChevronVisible && !rightElement ? (
        <DirectionalIcon name="chevron-forward" size={iconSizes.lg} color={colors.textMuted} />
      ) : null}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    minHeight: controlSizes.settingsRow,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  label: {
    flex: ValueConstants.one,
    marginStart: spacing.md,
  },
});
