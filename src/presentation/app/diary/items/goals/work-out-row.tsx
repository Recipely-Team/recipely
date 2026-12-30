import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { DirectionalIcon } from '@presentation/base/widgets/direction/directional-icon';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, diarySizes, fontSizes, fontWeights, iconSizes, opacities, radii, spacing } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';
import { ValueConstants } from '@core/constants';

export interface WorkOutRowProps {
  onPress: () => void;
}

/** The first row of the Daily goals sheet: "Work out my goals", from height, weight and activity. */
export const WorkOutRow = ({ onPress }: WorkOutRowProps): React.JSX.Element => {
  const strings = useTranslations().diary.workOut;
  const colors = useTheme().colors;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: colors.surface, borderColor: colors.cardBorder, opacity: pressed ? opacities.pressedStrong : opacities.full },
      ]}
    >
      <Ionicons name="calculator-outline" size={iconSizes.xxl} color={colors.primary} />
      <View style={styles.text}>
        <SizedText size={fontSizes.body} weight={fontWeights.bold}>
          {strings.title}
        </SizedText>
        <SizedText size={fontSizes.small} muted>
          {strings.hint}
        </SizedText>
      </View>
      <DirectionalIcon name="chevron-forward" size={iconSizes.lg} color={colors.textMuted} />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: diarySizes.workOutRowMinHeight,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: borderWidths.hairline,
  },
  text: { flex: ValueConstants.one, gap: spacing.xxs },
});
