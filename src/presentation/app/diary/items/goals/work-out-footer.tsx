import { StyleSheet, View } from 'react-native';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { PrimaryButton } from '@presentation/base/widgets/buttons/primary-button';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { controlSizes, fontSizes, fontWeights, opacities, radii, spacing } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';
import { ValueConstants } from '@core/constants';

export interface WorkOutFooterProps {
  onBack: () => void;
  onFinish: () => void;
}

/** Back to the goal fields, or fill them from the answers. */
export const WorkOutFooter = ({ onBack, onFinish }: WorkOutFooterProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        onPress={onBack}
        style={({ pressed }) => [styles.back, { backgroundColor: colors.surface, opacity: pressed ? opacities.pressedStrong : opacities.full }]}
      >
        <SizedText size={fontSizes.body} weight={fontWeights.bold} style={styles.label}>
          {t.common.back}
        </SizedText>
      </Pressable>
      <View style={styles.finish}>
        <PrimaryButton label={t.diary.workOut.show} onPress={onFinish} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  back: {
    flex: ValueConstants.one,
    minHeight: controlSizes.button,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  finish: { flex: ValueConstants.two },
  label: { textAlign: 'center' },
});
