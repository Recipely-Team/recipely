import { StyleSheet } from 'react-native';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { controlSizes, fontSizes, fontWeights, opacities, radii, spacing } from '@presentation/base/theme';
import { cookedPhotoSizes } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/cooked-photo-sizes';
import { ValueConstants } from '@core/constants';

export interface SheetButtonProps {
  label: string;
  onPress: () => void;
  /** The action the sheet is for; the other button is the quiet one. */
  isPrimary: boolean;
  disabled?: boolean;
}

/** A button in the cooked photo sheets: two share a row, and stack when large text needs the width. */
export const SheetButton = ({ label, onPress, isPrimary, disabled = false }: SheetButtonProps): React.JSX.Element => {
  const colors = useTheme().colors;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: isPrimary ? colors.primary : colors.surface,
          opacity: disabled ? opacities.disabled : pressed ? opacities.pressedSubtle : opacities.full,
        },
      ]}
    >
      <SizedText size={fontSizes.body} weight={fontWeights.semibold} color={isPrimary ? colors.primaryText : colors.text} style={styles.label}>
        {label}
      </SizedText>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    flexGrow: ValueConstants.one,
    flexBasis: cookedPhotoSizes.sheetButtonMin,
    minHeight: controlSizes.button,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    textAlign: 'center',
  },
});
