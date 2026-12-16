import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, diarySizes, fontSizes, fontWeights, iconSizes, radii, spacing } from '@presentation/base/theme';
import { ValueConstants } from '@core/constants';

export interface ActivityOptionRowProps {
  label: string;
  hint: string;
  isSelected: boolean;
  onPress: () => void;
}

/** One answer to "How active are you?", with an example under it. */
export const ActivityOptionRow = ({ label, hint, isSelected, onPress }: ActivityOptionRowProps): React.JSX.Element => {
  const colors = useTheme().colors;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: isSelected }}
      onPress={onPress}
      style={[styles.row, { backgroundColor: colors.surface, borderColor: isSelected ? colors.primary : colors.cardBorder }]}
    >
      <Ionicons
        name={isSelected ? 'radio-button-on' : 'radio-button-off'}
        size={iconSizes.xl}
        color={isSelected ? colors.primary : colors.textMuted}
      />
      <View style={styles.text}>
        <SizedText size={fontSizes.body} weight={fontWeights.semibold}>
          {label}
        </SizedText>
        <SizedText size={fontSizes.small} muted>
          {hint}
        </SizedText>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: diarySizes.activityRowMinHeight,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: borderWidths.thin,
  },
  text: { flex: ValueConstants.one, gap: spacing.xxs },
});
