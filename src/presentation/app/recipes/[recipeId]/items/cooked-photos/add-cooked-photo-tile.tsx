import { StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, fontSizes, fontWeights, iconSizes, opacities, radii, spacing } from '@presentation/base/theme';
import { cookedPhotoSizes } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/cooked-photo-sizes';
import { useTranslations } from '@presentation/i18n';

export interface AddCookedPhotoTileProps {
  width: number;
  onPress: () => void;
}

/** "Add yours", always the first tile. Its shape is a minimum, so a long label grows it. */
export const AddCookedPhotoTile = ({ width, onPress }: AddCookedPhotoTileProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        {
          width,
          minHeight: width / cookedPhotoSizes.photoRatio,
          borderColor: colors.primary,
          backgroundColor: colors.chipBackground,
          opacity: pressed ? opacities.pressedSubtle : opacities.full,
        },
      ]}
    >
      <Ionicons name="camera-outline" size={iconSizes.xxl} color={colors.primary} />
      <SizedText size={fontSizes.caption} weight={fontWeights.bold} color={colors.chipText} style={styles.label}>
        {t.cookedPhotos.add}
      </SizedText>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  tile: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.lg,
    borderWidth: borderWidths.thin,
    borderStyle: 'dashed',
  },
  label: {
    textAlign: 'center',
  },
});
