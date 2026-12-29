import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { isBlank } from '@core/guards/type-guards';
import { MediaType } from '@domain/recipes/media/media-type';
import type { EditableRecipe } from '@presentation/app/create-recipe/model/drafting/editable-recipe';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { controlSizes, fontWeights, iconSizes, mediaSizes, radii, spacing } from '@presentation/base/theme';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { RecipeImage } from '@presentation/base/widgets/media/recipe-image';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { useTranslations } from '@presentation/i18n';

export interface PreviewCoverProps {
  recipe: EditableRecipe;
  /** Null while editing a saved recipe: its photos are managed on its own page. */
  onOpenPhotos: (() => void) | null;
}

/** The recipe's first photo, with the button that changes it. */
export const PreviewCover = ({ recipe, onOpenPhotos }: PreviewCoverProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const cover = recipe.media.find((m) => m.type === MediaType.Image);
  const photoLabel = cover !== undefined ? t.createRecipe.changePhoto : t.createRecipe.addPhoto;

  return (
    <View style={[styles.cover, { backgroundColor: colors.skeleton }]}>
      <RecipeImage accessibilityLabel={isBlank(recipe.name) ? null : recipe.name} uri={cover?.url} focus={cover?.focus} style={styles.coverImage} placeholderLabel={t.recipes.noPhoto} />
      {onOpenPhotos !== null ? (
        <Pressable
          onPress={onOpenPhotos}
          style={[styles.photoBtn, { backgroundColor: colors.overlay }]}
          accessibilityRole="button"
          accessibilityLabel={photoLabel}
        >
          <Ionicons name="camera" size={iconSizes.md} color={colors.onOverlay} />
          <ThemedText variant="caption" style={[styles.photoLabel, { color: colors.onOverlay }]}>
            {photoLabel}
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  cover: { height: mediaSizes.heroImageHeight, maxHeight: mediaSizes.coverMaxHeight },
  coverImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  photoBtn: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs2,
    minHeight: controlSizes.iconBtn,
    paddingHorizontal: spacing.md,
    borderRadius: radii.round,
  },
  photoLabel: { fontWeight: fontWeights.semibold },
});
