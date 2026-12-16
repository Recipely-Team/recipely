import { StyleSheet } from 'react-native';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { RecipeImage } from '@presentation/base/widgets/media/recipe-image';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, fontSizes, fontWeights, opacities, radii, spacing } from '@presentation/base/theme';
import { formatTimeAgo } from '@presentation/base/utils/format-time-ago';
import { cookedPhotoSizes } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/cooked-photo-sizes';
import { useTranslations } from '@presentation/i18n';
import { ValueConstants } from '@core/constants';
import type { CookedPhotoEntity } from '@domain/cooked-photos/cooked-photo-entity';

export interface CookedPhotoTileProps {
  photo: CookedPhotoEntity;
  isOwn: boolean;
  width: number;
  onPress: () => void;
}

/** One cooked photo with its cook and age. The whole tile is one button. */
export const CookedPhotoTile = ({ photo, isOwn, width, onPress }: CookedPhotoTileProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const name = isOwn ? t.cookedPhotos.you : photo.cookDisplayName;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.cookedPhotos.photoBy.replace('{name}', name)}
      onPress={onPress}
      style={({ pressed }) => [{ width, opacity: pressed ? opacities.pressedSubtle : opacities.full }]}
    >
      <RecipeImage
        uri={photo.url}
        accessibilityLabel={null}
        placeholderCompact
        style={[styles.photo, { borderColor: colors.cardBorder, backgroundColor: colors.skeleton }]}
      />
      <SizedText size={fontSizes.caption} weight={fontWeights.semibold} numberOfLines={ValueConstants.one} style={styles.name}>
        {name}
      </SizedText>
      <SizedText size={fontSizes.caption} color={colors.textMuted} numberOfLines={ValueConstants.one}>
        {formatTimeAgo(t, photo.createdAt)}
      </SizedText>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  photo: {
    width: '100%',
    aspectRatio: cookedPhotoSizes.photoRatio,
    borderRadius: radii.lg,
    borderWidth: borderWidths.hairline,
  },
  name: {
    marginTop: spacing.sm,
  },
});
