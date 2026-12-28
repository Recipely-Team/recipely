import { StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, controlSizes, fontWeights, iconSizes, opacities, radii, spacing } from '@presentation/base/theme';
import { ValueConstants } from '@core/constants';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';

export interface DietChipProps {
  label: string;
  /** `radio` for how somebody eats (one answer), `checkbox` for what they avoid (any number). */
  role: 'radio' | 'checkbox';
  isOn: boolean;
  onPress: () => void;
}

/** One choice on the diet screen; a tick as well as the colour says it is on. */
export const DietChip = ({ label, role, isOn, onPress }: DietChipProps): React.JSX.Element => {
  const colors = useTheme().colors;
  const color = isOn ? colors.primaryText : colors.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={{ checked: isOn }}
      style={({ pressed }) => [
        styles.chip,
        { opacity: pressed ? opacities.pressed : opacities.full },
        isOn ? { backgroundColor: colors.primary, borderColor: colors.primary } : { backgroundColor: colors.surface, borderColor: colors.inputBorder },
      ]}
    >
      {isOn ? <Ionicons name="checkmark" size={iconSizes.md} color={color} /> : null}
      <ThemedText variant="body" style={[styles.label, { color }]}>
        {label}
      </ThemedText>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    maxWidth: '100%',
    minHeight: controlSizes.touchTarget,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radii.round,
    borderWidth: borderWidths.hairline,
  },
  label: { fontWeight: fontWeights.semibold, flexShrink: ValueConstants.one },
});
