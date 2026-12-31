import { StyleSheet, View } from 'react-native';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { LinearGradient } from 'expo-linear-gradient';
import { RecipePreviewEditor } from '@presentation/app/create-recipe/body/recipe-preview-editor';
import { RefineDock } from '@presentation/app/create-recipe/body/refine-dock';
import { CreateRecipeHeader } from '@presentation/app/create-recipe/body/create-recipe-header';
import type { UseCreateRecipeResult } from '@presentation/app/create-recipe/model/use-create-recipe-result';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { controlSizes } from '@presentation/base/theme';
import { Numbers } from '@shared-kernel/core';
import { useTranslations } from '@presentation/i18n';

export interface CreateRecipePreviewProps {
  vm: UseCreateRecipeResult;
}

/**
 * Preview-phase view: sticky header, the refine-progress bar, the scrollable
 * recipe editor, and the assistant refine dock (with a dimming backdrop when the
 * transcript is expanded). All state and handlers come from the parent screen.
 */
export const CreateRecipePreview = ({ vm }: CreateRecipePreviewProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  // Written from a prompt, read from a post, page or file, or refined since; a recipe typed by hand is none of them.
  const hasAiHelped = vm.canRegenerate || vm.importReview !== null || vm.chatHistory.length > Numbers.zero;

  return (
    <>
      <CreateRecipeHeader
        title={vm.headerTitle}
        showAiBadge={!vm.isEditingSaved && hasAiHelped}
        saveLabel={vm.saveLabel}
        isSaving={vm.isSaving}
        hasTopNavigation={vm.hasTopNavigation}
        // The language box above it already clears the status bar.
        topInset={Numbers.zero}
        onClose={vm.onClose}
        onSave={vm.onSave}
      />

      {vm.refining ? (
        <View style={[styles.refiningTrack, { backgroundColor: colors.border }]}>
          <LinearGradient
            colors={[colors.primaryGradientStart, colors.primaryGradientEnd]}
            start={{ x: Numbers.zero, y: Numbers.zero }}
            end={{ x: Numbers.one, y: Numbers.zero }}
            style={styles.refiningFill}
          />
        </View>
      ) : null}

      <View style={styles.content}>
        <RecipePreviewEditor
          recipe={vm.recipe}
          fieldErrors={vm.fieldErrors}
          onChangeName={(v) => vm.onUpdateField('name', v)}
          onChangeCuisine={(v) => vm.onUpdateField('cuisine', v)}
          onChangeCategory={(v) => vm.onUpdateField('category', v)}
          onChangeServings={(v) => vm.onUpdateField('servings', v)}
          onChangeDifficulty={(v) => vm.onUpdateField('difficulty', v)}
          onChangePrep={(v) => vm.onUpdateField('prepTimeMinutes', v)}
          onChangeCook={(v) => vm.onUpdateField('cookTimeMinutes', v)}
          onChangeIngredient={vm.onChangeIngredient}
          onRemoveIngredient={vm.onRemoveIngredient}
          onAddIngredientAt={vm.onAddIngredientAt}
          onMoveIngredient={vm.onMoveIngredient}
          onRemoveIngredientGroup={vm.onRemoveIngredientGroup}
          onAddIngredientGroup={vm.onAddIngredientGroup}
          onChangeStep={vm.onChangeStep}
          onRemoveStep={vm.onRemoveStep}
          onAddStep={vm.onAddStep}
          onOpenPhotos={vm.isEditingSaved ? null : vm.onOpenPhotos}
          importReview={vm.importReview}
        />
      </View>

      {vm.chatExpanded ? (
        // Dims the editor behind the open transcript; tap collapses it.
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
          onPress={vm.onCollapseChat}
          accessibilityRole="button"
          accessibilityLabel={t.common.close}
        />
      ) : null}
      <RefineDock
        chatHistory={vm.chatHistory}
        chatInput={vm.chatInput}
        onChangeChatInput={vm.onChangeChatInput}
        expanded={vm.chatExpanded}
        onExpand={vm.onExpandChat}
        onCollapse={vm.onCollapseChat}
        refining={vm.refining}
        canRegenerate={vm.canRegenerate}
        onRegenerate={vm.onRegenerate}
        onSubmit={vm.onSubmitRefine}
        proposal={vm.proposal}
        onAcceptProposal={vm.onAcceptProposal}
        onRejectProposal={vm.onRejectProposal}
        bottomInset={vm.hasTopNavigation ? Numbers.zero : vm.insets.bottom}
      />
    </>
  );
};

const styles = StyleSheet.create({
  refiningTrack: {
    height: controlSizes.progressBarThin,
    overflow: 'hidden',
  },
  refiningFill: {
    height: controlSizes.progressBarThin,
    width: '40%',
  },
  content: {
    flex: Numbers.one,
  },
});
