import { StyleSheet } from 'react-native';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { controlSizes, fontSizes, fontWeights, opacities, spacing } from '@presentation/base/theme';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { SizedText } from '@presentation/base/widgets/text/sized-text';

export interface HouseholdTextButtonProps {
  label: string;
  onPress: () => void;
  isDanger?: boolean;
  isDisabled?: boolean;
}

/** The quieter action under a primary button. */
export const HouseholdTextButton = ({ label, onPress, isDanger = false, isDisabled = false }: HouseholdTextButtonProps): React.JSX.Element => {
  const colors = useTheme().colors;
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
      style={({ pressed }) => [styles.button, { opacity: pressed || isDisabled ? opacities.pressed : opacities.full }]}
    >
      <SizedText size={fontSizes.body} weight={fontWeights.semibold} color={isDanger ? colors.danger : colors.primary} style={styles.label}>
        {label}
      </SizedText>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: { minHeight: controlSizes.touchTarget, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  label: { textAlign: 'center' },
});
