import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { ValueConstants } from '@core/constants';
import type { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { aspectRatios, borderWidths, controlSizes, fontSizes, fontWeights, iconSizes, opacities, radii, spacing } from '@presentation/base/theme';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { RoundIconButton } from '@presentation/base/widgets/buttons/round-icon-button';
import { RecipeImage } from '@presentation/base/widgets/media/recipe-image';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTranslations } from '@presentation/i18n';

export interface CollectionRecipeTileProps {
  recipe: RecipeSummaryEntity;
  onOpen: (recipeId: string) => void;
  onToggleSave: (recipeId: string) => void;
}

/**
 * A recipe in a collection: 4:3 photo (radius `lg`), name (two lines), minutes.
 * The bookmark unsaves it, which takes it out of every collection.
 */
const CollectionRecipeTileComponent = ({ recipe, onOpen, onToggleSave }: CollectionRecipeTileProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  return (
    <View style={styles.cell}>
      <Pressable
        onPress={() => onOpen(recipe.id)}
        accessibilityRole="button"
        accessibilityLabel={recipe.name}
        style={({ pressed }) => [styles.tile, { opacity: pressed ? opacities.pressedSubtle : opacities.full }]}
      >
        <View style={[styles.photo, { backgroundColor: colors.skeleton, borderColor: colors.cardBorder }]}>
          <RecipeImage uri={recipe.image} focus={recipe.imageFocus} style={styles.image} accessibilityLabel={null} placeholderCompact />
        </View>
        <SizedText size={fontSizes.medium} weight={fontWeights.bold} numberOfLines={ValueConstants.two}>
          {recipe.name}
        </SizedText>
        {recipe.totalTimeMinutes === null ? null : (
          <SizedText size={fontSizes.caption} color={colors.textSubtle} numberOfLines={ValueConstants.one}>
            {t.recipes.heroTotalMin.replace('{n}', String(recipe.totalTimeMinutes))}
          </SizedText>
        )}
      </Pressable>
      <View style={styles.save}>
        <RoundIconButton
          icon="bookmark"
          accessibilityLabel={t.recipes.saved}
          onPress={() => onToggleSave(recipe.id)}
          size={controlSizes.iconBtnSm}
          iconSize={iconSizes.md}
          padToTouchTarget
        />
      </View>
    </View>
  );
};

export const CollectionRecipeTile = memo(CollectionRecipeTileComponent);

const styles = StyleSheet.create({
  cell: { flex: ValueConstants.one, padding: spacing.sm },
  tile: { gap: spacing.xs },
  photo: { aspectRatio: aspectRatios.cardCoverTall, borderRadius: radii.lg, borderWidth: borderWidths.hairline, overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  save: { position: 'absolute', top: spacing.md, right: spacing.md },
});
