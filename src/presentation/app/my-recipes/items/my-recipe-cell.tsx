import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { RecipeCard } from '@presentation/base/widgets/cards/recipe-card';
import { WebRecipeListItem } from '@presentation/base/widgets/cards/web-recipe-list-item';
import type { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import { ValueConstants } from '@core/constants';
import { useTranslations } from '@presentation/i18n';
import { useTaxonomyLabel } from '@presentation/base/taxonomy/use-taxonomy-label';
import { difficultyLabel } from '@presentation/base/taxonomy/difficulty-label';
import { GRID_CELL_INSET, GRID_GAP } from '@presentation/app/my-recipes/model/grid-metrics';

export interface MyRecipeCellProps {
  recipe: RecipeSummaryEntity;
  gridColumns: number;
  isExpanded: boolean;
  /** The Created tab: the viewer's own recipe, so the card shows its status and photo edit. */
  ownedByMe: boolean;
  onOpen: (id: string) => void;
  onToggleSave: (id: string) => void;
}

/**
 * One recipe in a My-Recipes tab: the web card on wide layouts, the phone card
 * otherwise, in a grid cell when there is more than one column.
 *
 * @remarks
 * **Memoised, with id handlers.** It was an inline `renderItem` closure; the
 * list now passes the screen's stable handlers, so a re-render of the screen
 * re-renders no card.
 */
const MyRecipeCellComponent = ({
  recipe,
  gridColumns,
  isExpanded,
  ownedByMe,
  onOpen,
  onToggleSave,
}: MyRecipeCellProps): React.JSX.Element => {
  const t = useTranslations();
  const { cuisineLabel } = useTaxonomyLabel();
  return (
    <View style={gridColumns > ValueConstants.one ? styles.gridCell : null}>
      {isExpanded ? (
        <WebRecipeListItem recipe={recipe} onOpen={onOpen} onToggleSave={onToggleSave} ownedByMe={ownedByMe} />
      ) : (
        <RecipeCard
          name={recipe.name}
          image={recipe.image}
          imageFocus={recipe.imageFocus}
          cuisine={cuisineLabel(recipe.cuisine).name}
          difficulty={difficultyLabel(t, recipe.difficulty)}
          rating={recipe.rating}
          photoCount={recipe.photoCount}
          onPress={() => onOpen(recipe.id)}
          {...(ownedByMe ? { ownerStatus: recipe.ownerStatus, onEditPhotos: () => onOpen(recipe.id) } : {})}
        />
      )}
    </View>
  );
};

export const MyRecipeCell = memo(MyRecipeCellComponent);

const styles = StyleSheet.create({
  gridCell: {
    flex: ValueConstants.one,
    paddingHorizontal: GRID_CELL_INSET,
    paddingBottom: GRID_GAP,
  },
});
