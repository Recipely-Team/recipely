import type { ComponentProps } from 'react';
import { StyleSheet } from 'react-native';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import type Ionicons from '@expo/vector-icons/Ionicons';
import { DirectionalIcon } from '@presentation/base/widgets/direction/directional-icon';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, controlSizes, iconSizes, opacities, radii } from '@presentation/base/theme';

export interface CreatorsRoundButtonProps {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
}

/** The 44 round surface button of the creators pages' top bar — back, share. */
export const CreatorsRoundButton = ({ icon, label, onPress }: CreatorsRoundButtonProps): React.JSX.Element => {
  const colors = useTheme().colors;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.round,
        { backgroundColor: colors.surface, borderColor: colors.border },
        { opacity: pressed ? opacities.pressed : opacities.full },
      ]}
    >
      <DirectionalIcon name={icon} size={iconSizes.xl} color={colors.text} />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  round: {
    width: controlSizes.touchTarget,
    height: controlSizes.touchTarget,
    borderRadius: radii.round,
    borderWidth: borderWidths.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
