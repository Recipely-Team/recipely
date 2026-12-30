import { StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { BrandColors } from '@presentation/base/theme/colors/palette/brand-colors';
import { photoViewerSizes } from '@presentation/app/recipes/[recipeId]/model/photos/photo-viewer-sizes';
import { Numbers } from '@shared-kernel/core';

/**
 * The shade across the top of the phone hero, so the back, share, like and
 * save circles and the status bar read on a white plate. Decorative and
 * untouchable.
 */
export const HeroTopScrim = (): React.JSX.Element => {
  const colors = useTheme().colors;

  return (
    <LinearGradient
      pointerEvents="none"
      colors={[colors.overlayLight, BrandColors.photoScrimClear]}
      start={{ x: Numbers.zero, y: Numbers.zero }}
      end={{ x: Numbers.zero, y: Numbers.one }}
      style={styles.scrim}
    />
  );
};

const styles = StyleSheet.create({
  scrim: {
    position: 'absolute',
    top: Numbers.zero,
    start: Numbers.zero,
    end: Numbers.zero,
    height: photoViewerSizes.topScrimHeight,
  },
});
