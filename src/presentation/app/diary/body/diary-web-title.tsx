import { StyleSheet, View } from 'react-native';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { borderWidths, controlSizes, diarySizes, fontSizes, fontWeights, iconSizes, opacities, radii, spacing } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';
import { ValueConstants } from '@core/constants';

export interface DiaryWebTitleProps {
  onOpenGoals: () => void;
  /** The Plan / Log switch, drawn right after the title as the prototype has it. */
  modeSwitch?: React.ReactNode;
}

/**
 * The web page heading: "Diary", the Plan / Log switch beside it, and a ghost
 * "Daily goals" button at the far end. The site header carries the bell.
 */
export const DiaryWebTitle = ({ onOpenGoals, modeSwitch }: DiaryWebTitleProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const strings = t.diary;
  return (
    <View style={styles.row}>
      <SizedText accessibilityRole="header" size={diarySizes.pageTitleWeb} weight={fontWeights.heavy}>
        {strings.title}
      </SizedText>
      {modeSwitch === undefined ? null : <View style={styles.modeSwitch}>{modeSwitch}</View>}
      <View style={styles.spacer} />
      <Pressable
        onPress={onOpenGoals}
        accessibilityRole="button"
        style={({ pressed }) => [styles.ghost, { borderColor: colors.cardBorder, opacity: pressed ? opacities.pressedSubtle : opacities.full }]}
      >
        <Ionicons name="locate-outline" size={iconSizes.md} color={colors.text} />
        <SizedText size={fontSizes.medium} weight={fontWeights.semibold}>
          {strings.dailyGoals}
        </SizedText>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  spacer: { flex: ValueConstants.one },
  modeSwitch: { marginStart: spacing.sm },
  ghost: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs2,
    minHeight: controlSizes.floatingBtn,
    paddingHorizontal: spacing.md,
    borderRadius: radii.lg,
    borderWidth: borderWidths.hairline,
  },
});
