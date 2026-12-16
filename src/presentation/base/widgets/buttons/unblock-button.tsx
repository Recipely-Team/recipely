import { ActivityIndicator, StyleSheet } from 'react-native';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, controlSizes, fontSizes, fontWeights, opacities, radii, spacing } from '@presentation/base/theme';
import { withName } from '@presentation/base/utils/with-name';
import { useTranslations } from '@presentation/i18n';

export interface UnblockButtonProps {
  personName: string;
  isPending: boolean;
  onPress: () => void;
}

/** "Unblock", naming the person for a screen reader. It asks nothing first: a block can be put back. */
export const UnblockButton = ({ personName, isPending, onPress }: UnblockButtonProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  return (
    <Pressable
      onPress={onPress}
      disabled={isPending}
      accessibilityRole="button"
      accessibilityLabel={withName(t.blocks.unblockName, personName)}
      accessibilityState={{ busy: isPending, disabled: isPending }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: colors.surface, borderColor: colors.cardBorder, opacity: isPending ? opacities.disabled : pressed ? opacities.pressedSubtle : opacities.full },
      ]}
    >
      {isPending ? (
        <ActivityIndicator color={colors.text} />
      ) : (
        <SizedText size={fontSizes.medium} weight={fontWeights.bold}>
          {t.blocks.unblock}
        </SizedText>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: controlSizes.touchTarget,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.round,
    borderWidth: borderWidths.thin,
  },
});
