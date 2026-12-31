import { useState } from 'react';
import { TaxonomyPickerKind } from '@presentation/app/create-recipe/model/taxonomy-picker-kind';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AutoGrowTextInput } from '@presentation/base/widgets/inputs/auto-grow-text-input';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { spacing, radii, fontSizes, fontWeights, letterSpacings, borderWidths, controlSizes } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';
import type { Difficulty } from '@domain/recipes/difficulty';
import type { EditableRecipe } from '@presentation/app/create-recipe/model/drafting/editable-recipe';
import { RecipeSpecCard } from '@presentation/app/create-recipe/body/recipe-spec-card';
import { EditableItemsSection } from '@presentation/app/create-recipe/body/editable-items-section';
import { IngredientGroupCard } from '@presentation/app/create-recipe/items/ingredient-group-card';
import { IngredientLine } from '@domain/recipes/ingredients/ingredient-line';
import { IngredientList } from '@domain/recipes/ingredients/ingredient-list';
import { RecipeTipsSection } from '@presentation/app/create-recipe/body/recipe-tips-section';
import { PreviewCover } from '@presentation/app/create-recipe/items/preview-cover';
import { PreviewDietNotice } from '@presentation/app/create-recipe/items/preview-diet-notice';
import { StepRow } from '@presentation/app/create-recipe/items/step-row';
import { SelectTile } from '@presentation/app/create-recipe/items/select-tile';
import { TaxonomyPickerSheet } from '@presentation/app/create-recipe/sheets/taxonomy-picker-sheet';
import { TAXONOMY_PLACEHOLDER_EMOJI } from '@presentation/base/taxonomy/taxonomy-placeholder';
import { useTaxonomyLabel } from '@presentation/base/taxonomy/use-taxonomy-label';
import { FieldErrorText } from '@presentation/app/create-recipe/items/field-error-text';
import { NO_CREATE_RECIPE_FIELD_ERRORS } from '@presentation/app/create-recipe/model/validation/map-field-errors-to-inputs';
import type { CreateRecipeFieldErrors } from '@presentation/app/create-recipe/model/validation/create-recipe-field-errors';
import { Chars, Numbers } from '@shared-kernel/core';
import { useAssistantScrollable } from '@presentation/base/hooks/assistant/actions/use-assistant-scrollable';
import { useStableKeys } from '@presentation/app/create-recipe/hooks/use-stable-keys';
import { ImportReviewBlock } from '@presentation/app/create-recipe/body/import-review-block';
import { GuessedLinesContext } from '@presentation/app/create-recipe/model/review/guessed-lines-context';
import type { ImportReview } from '@presentation/app/create-recipe/model/review/import-review';
import { hasGuessedLine } from '@presentation/app/create-recipe/model/review/has-guessed-line';

/** A name is one line, however it was pasted. */
const LINE_BREAKS = /[\r\n]+/g;

const NO_GUESSES: ReadonlySet<string> = new Set();

export interface RecipePreviewEditorProps {
  recipe: EditableRecipe;
  /** Per-field backend validation messages, keyed by input — highlights the offending fields. */
  fieldErrors?: CreateRecipeFieldErrors['fields'];
  onChangeName: (value: string) => void;
  onChangeCuisine: (value: string) => void;
  onChangeCategory: (value: string) => void;
  onChangeServings: (value: number) => void;
  onChangeDifficulty: (value: Difficulty) => void;
  onChangePrep: (value: number) => void;
  onChangeCook: (value: number) => void;
  onChangeIngredient: (index: number, value: string) => void;
  onRemoveIngredient: (index: number) => void;
  onAddIngredientAt: (index: number) => void;
  onMoveIngredient: (from: number, to: number) => void;
  onAddIngredientGroup: () => void;
  onRemoveIngredientGroup: (headerIndex: number, itemIndices: readonly number[], keepItems: boolean) => void;
  onChangeStep: (index: number, value: string) => void;
  onRemoveStep: (index: number) => void;
  onAddStep: () => void;
  /** Null while editing a saved recipe: its photos are managed on its own page. */
  onOpenPhotos: (() => void) | null;
  /** An import's note, source and guessed lines; null for anything else. */
  importReview?: ImportReview | null;
}

/** Inline live editor of every recipe field shown in the preview phase. */
export const RecipePreviewEditor = ({
  recipe,
  fieldErrors = NO_CREATE_RECIPE_FIELD_ERRORS.fields,
  onChangeName,
  onChangeCuisine,
  onChangeCategory,
  onChangeServings,
  onChangeDifficulty,
  onChangePrep,
  onChangeCook,
  onChangeIngredient,
  onRemoveIngredient,
  onAddIngredientAt,
  onMoveIngredient,
  onAddIngredientGroup,
  onRemoveIngredientGroup,
  onChangeStep,
  onRemoveStep,
  onAddStep,
  onOpenPhotos,
  importReview = null,
}: RecipePreviewEditorProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const scrollable = useAssistantScrollable();
  const { cuisineLabel, categoryLabel } = useTaxonomyLabel();
  const [picker, setPicker] = useState<TaxonomyPickerKind | null>(null);
  const stepKeys = useStableKeys(recipe.instructions);
  const cuisine = recipe.cuisine !== null ? cuisineLabel(recipe.cuisine) : null;
  const category = categoryLabel(recipe.category);
  // Group headings are structure, not items.
  const ingredientList = IngredientList.of(recipe.ingredients);
  const ingredientGroups = ingredientList.groups();
  const ingredientCount = ingredientList.filledCount;
  const stepCount = recipe.instructions.filter((s) => s.trim().length > Numbers.zero).length;

  return (
    <ScrollView
      {...scrollable}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.scroll}
    >
      <PreviewCover recipe={recipe} onOpenPhotos={onOpenPhotos} />

      <GuessedLinesContext.Provider value={importReview?.guessed ?? NO_GUESSES}>
      <View style={styles.body}>
        {importReview ? <ImportReviewBlock review={importReview} showLegend={hasGuessedLine(recipe, importReview.guessed)} /> : null}
        <View>
          {/* Wraps: one line showed only the end of a long name on Android. Enter finishes, it adds no line. */}
          <AutoGrowTextInput
            minHeight={controlSizes.iconBtn}
            submitBehavior="blurAndSubmit"
            // The web field knows only the older name.
            blurOnSubmit
            value={recipe.name}
            onChangeText={(name) => onChangeName(name.replace(LINE_BREAKS, Chars.space))}
            placeholder={t.createRecipe.namePlaceholder}
            placeholderTextColor={colors.textMuted}
            style={[
              styles.nameInput,
              { color: colors.text },
              fieldErrors.name !== undefined
                ? { borderWidth: borderWidths.thin, borderColor: colors.danger, borderRadius: radii.md, padding: spacing.sm }
                : null,
            ]}
          />
          {fieldErrors.name !== undefined ? <FieldErrorText message={fieldErrors.name} /> : null}
          <View style={styles.taxonomyRow}>
            <SelectTile
              label={t.createRecipe.cuisineLabel}
              emoji={cuisine?.emoji ?? TAXONOMY_PLACEHOLDER_EMOJI}
              value={cuisine?.name ?? null}
              placeholder={t.createRecipe.selectCuisine}
              onPress={() => setPicker(TaxonomyPickerKind.Cuisine)}
              error={fieldErrors.cuisine}
            />
            <SelectTile
              label={t.createRecipe.categoryLabel}
              emoji={category.emoji}
              value={category.name}
              placeholder={t.createRecipe.selectCategory}
              onPress={() => setPicker(TaxonomyPickerKind.Category)}
              error={fieldErrors.category}
            />
          </View>
        </View>

        <RecipeSpecCard
          recipe={recipe}
          fieldErrors={fieldErrors}
          onChangeServings={onChangeServings}
          onChangeDifficulty={onChangeDifficulty}
          onChangePrep={onChangePrep}
          onChangeCook={onChangeCook}
        />

        <PreviewDietNotice recipe={recipe} />

        <EditableItemsSection
          icon="restaurant-outline"
          title={t.recipes.ingredients}
          count={ingredientCount}
          error={fieldErrors.ingredients}
          listGap={spacing.sm}
          // Ingredients are added per card; the section adds groups.
          onAdd={onAddIngredientGroup}
          addLabel={t.createRecipe.addGroup}
        >
          {ingredientGroups.map((group) => (
            <IngredientGroupCard
              key={group.headerIndex}
              group={group}
              onChangeItem={onChangeIngredient}
              onRemoveItem={onRemoveIngredient}
              onMoveItem={(index, direction) => onMoveIngredient(index, index + direction)}
              onAddItem={() =>
                onAddIngredientAt(
                  group.items.length > Numbers.zero
                    ? (group.items[group.items.length - Numbers.one]?.index ?? Numbers.zero) +
                      Numbers.one
                    : group.headerIndex + Numbers.one,
                )
              }
              onRenameGroup={(label) =>
                onChangeIngredient(group.headerIndex, IngredientLine.heading(label))
              }
              onDeleteGroup={(shouldKeepItems) =>
                onRemoveIngredientGroup(
                  group.headerIndex,
                  group.items.map((item) => item.index),
                  shouldKeepItems,
                )
              }
            />
          ))}
        </EditableItemsSection>

        <EditableItemsSection
          icon="flame"
          title={t.recipes.instructions}
          count={stepCount}
          error={fieldErrors.instructions}
          listGap={spacing.sm}
          onAdd={onAddStep}
          addLabel={t.createRecipe.addStep}
        >
          {recipe.instructions.map((value, i) => (
            <StepRow
              key={stepKeys[i]}
              index={i}
              value={value}
              onChange={(v) => onChangeStep(i, v)}
              onRemove={() => onRemoveStep(i)}
              removeLabel={t.mediaPicker.remove}
            />
          ))}
        </EditableItemsSection>

        <RecipeTipsSection tips={recipe.tips} />
      </View>
      </GuessedLinesContext.Provider>

      <TaxonomyPickerSheet
        visible={picker === TaxonomyPickerKind.Cuisine}
        kind="cuisine"
        selected={recipe.cuisine}
        onSelect={onChangeCuisine}
        onClose={() => setPicker(null)}
      />
      <TaxonomyPickerSheet
        visible={picker === TaxonomyPickerKind.Category}
        kind="category"
        selected={recipe.category}
        onSelect={onChangeCategory}
        onClose={() => setPicker(null)}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: {
    paddingBottom: spacing.lg,
  },
  body: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    gap: spacing.lg,
  },
  nameInput: {
    fontSize: fontSizes.title,
    fontWeight: fontWeights.heavy,
    letterSpacing: letterSpacings.tighter,
    padding: Numbers.zero,
  },
  taxonomyRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
});
