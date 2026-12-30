import { StyleSheet } from 'react-native';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { DirectionalIcon } from '@presentation/base/widgets/direction/directional-icon';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { useGoBackOrHome } from '@presentation/base/hooks/navigation/use-go-back-or-home';
import { controlSizes, iconSizes, radii, spacing, zIndices } from '@presentation/base/theme';

export interface DetailBackButtonProps {
  /**
   * Where back actually goes.
   *
   * The glyph alone announced nothing at all to a screen reader, so the label
   * names the destination rather than the chevron.
   */
  label: string;
  /** Below the status bar: the gallery runs edge to edge underneath it. */
  top: number;
}

/** The floating back control over the photo, on the phone layout only. */
export const DetailBackButton = ({ label, top }: DetailBackButtonProps): React.JSX.Element => {
  const colors = useTheme().colors;
  const goBackOrHome = useGoBackOrHome();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={goBackOrHome}
      style={[styles.button, { top, backgroundColor: colors.overlayLight }]}
    >
      <DirectionalIcon name="chevron-back" size={iconSizes.xxl} color={colors.onOverlay} />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  // Pinned: a circle, not a text box.
  button: {
    position: 'absolute',
    start: spacing.lg,
    width: controlSizes.floatingBtn,
    height: controlSizes.floatingBtn,
    borderRadius: radii.round,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: zIndices.floatingAction,
  },
});
