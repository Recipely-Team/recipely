import { type RefObject, useCallback, useMemo, useRef, useState } from 'react';
import { Dimensions, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';
import { recipeFacts } from '@presentation/app/recipes/[recipeId]/model/recipe-facts';
import { usePortionScaling } from '@presentation/app/recipes/[recipeId]/hooks/use-portion-scaling';
import { spokenIngredientLines } from '@presentation/app/recipes/[recipeId]/model/portions/spoken-ingredient-lines';
import { cookTimerId } from '@presentation/app/recipes/[recipeId]/model/cook-timer-slot';
import type { UseRecipeDetailResult } from '@presentation/app/recipes/[recipeId]/model/use-recipe-detail-result';
import { personalFacts } from '@presentation/app/recipes/[recipeId]/model/personal-facts';
import { useRecipeNote } from '@presentation/app/recipes/[recipeId]/hooks/notes/use-recipe-note';
import { useAssistantRecipeNote } from '@presentation/app/recipes/[recipeId]/hooks/notes/use-assistant-recipe-note';
import { useDietProfile } from '@presentation/base/hooks/diet/use-diet-profile';
import { useAssistantConfirmation } from '@presentation/base/hooks/assistant/actions/use-assistant-confirmation';
import { useAssistantRecipeActions } from '@presentation/base/hooks/assistant/actions/use-assistant-recipe-actions';
import { useAssistantSaveToCollection } from '@presentation/base/hooks/assistant/actions/collections/use-assistant-save-to-collection';
import { useAssistantScroll } from '@presentation/base/hooks/assistant/actions/use-assistant-scroll';
import type { AssistantScrollDirectionType } from '@presentation/base/hooks/assistant/args/scrolling/assistant-scroll-direction';
import { moveScrollTo } from '@presentation/base/hooks/assistant/args/scrolling/move-scroll-to';
import { scrollTargetFor } from '@presentation/base/hooks/assistant/args/scrolling/scroll-tuning';
import { pauseTimer, resumeTimer, startTimer, stopTimer } from '@presentation/base/timers/timer-controls';
import { CharConstants, ValueConstants } from '@core/constants';

interface RecipeDetailAssistant {
  unsavePending: boolean;
  confirmUnsave: () => void;
  cancelUnsave: () => void;
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
}

/**
 * Wires the recipe detail screen to the voice assistant: its actions, the cook timer,
 * spoken confirmations and scrolling.
 *
 * @remarks
 * - **Unsave asks first**, so the pending unsave lives here and the screen's sheet reads it.
 * - **"Save it to Desserts" files this recipe** in a collection by name (`useAssistantSaveToCollection`).
 * - **It reads the lines the screen shows**: scaled to the chosen servings and
 *   units (`usePortionScaling`), headings read as their labels.
 * - **It knows the viewer's note and what they avoid here** (`personalFacts`): a note is written
 *   whole, so "add less salt to my note" needs the words already there.
 * - **The cook timer is driven, never watched**: the controls go straight to `timer-controls`.
 *   `useRecipeTimer` would subscribe this hook — and with it the whole detail tree — to the
 *   one-second tick while the countdown runs; only the time card needs to re-render.
 * - **One confirmation at a time**: delete is a modal over everything, and sheets drawn later
 *   (share, sign-in) take the spoken answer away from unsave.
 */
export const useRecipeDetailAssistant = (
  vm: UseRecipeDetailResult,
  scrollViewRef: RefObject<ScrollViewInstance | null>,
): RecipeDetailAssistant => {
  const [isUnsavePending, setUnsavePending] = useState(false);
  const scrollOffset = useRef(ValueConstants.zero);
  const scrollDetail = useCallback(
    (direction: AssistantScrollDirectionType): boolean =>
      moveScrollTo(
        scrollViewRef.current,
        scrollTargetFor(direction, scrollOffset.current, Dimensions.get('window').height),
      ),
    [scrollViewRef],
  );
  const portions = usePortionScaling(vm.recipe ?? null);
  const ingredients = useMemo(() => spokenIngredientLines(portions.ingredients), [portions.ingredients]);
  const note = useRecipeNote(vm.recipeId);
  const diet = useDietProfile();
  const timerId = cookTimerId(vm.recipeId);
  const recipeName = vm.recipe?.name ?? CharConstants.empty;
  const cookMinutes = vm.recipe?.cookTimeMinutes ?? ValueConstants.zero;
  const startCookTimer = useCallback(
    () => void startTimer(timerId, vm.recipeId, recipeName, cookMinutes),
    [timerId, vm.recipeId, recipeName, cookMinutes],
  );
  const pauseCookTimer = useCallback(() => void pauseTimer(timerId), [timerId]);
  const resumeCookTimer = useCallback(() => void resumeTimer(timerId), [timerId]);
  const stopCookTimer = useCallback(() => void stopTimer(timerId), [timerId]);
  useAssistantRecipeActions({
    recipeId: vm.recipeId,
    recipeName,
    ingredients,
    instructions: vm.recipe?.instructions ?? [],
    cookTimeMinutes: cookMinutes,
    facts: [...recipeFacts(vm.recipe ?? null), ...personalFacts(note, diet.check(vm.recipe?.contents ?? null))],
    // "Who said what", for the reading only — the screen line carries the count.
    comments: (vm.commentState?.items ?? []).map(
      ({ comment }) => `${comment.authorDisplayName}: ${comment.body}`,
    ),
    isOwner: vm.isOwner,
    onPostComment: vm.onPostComment,
    onOpenDelete: vm.onOpenDelete,
    onRequestUnsave: () => setUnsavePending(true),
    canShare: vm.canShare,
    onOpenShare: vm.onOpenShare,
    onCopyToDraft: vm.onCopyToDraft,
    onStartCookTimer: startCookTimer,
    onPauseTimer: pauseCookTimer,
    onResumeTimer: resumeCookTimer,
    onStopTimer: stopCookTimer,
    checkedIngredients: vm.checkedIngredients,
    completedSteps: vm.completedSteps,
    onToggleIngredient: vm.onToggleIngredient,
    onToggleStep: vm.onToggleStep,
  });
  useAssistantSaveToCollection(vm.recipeId);
  useAssistantRecipeNote(vm.recipeId);

  const confirmUnsave = (): void => {
    setUnsavePending(false);
    vm.onToggleSave();
  };
  const cancelUnsave = (): void => setUnsavePending(false);

  useAssistantConfirmation(vm.showDeleteSheet, vm.onConfirmDelete, vm.onCloseDelete);
  useAssistantConfirmation(
    isUnsavePending && !vm.showDeleteSheet && !vm.shareOpen && !vm.promptVisible,
    confirmUnsave,
    cancelUnsave,
  );
  useAssistantScroll(scrollDetail);

  return {
    unsavePending: isUnsavePending,
    confirmUnsave,
    cancelUnsave,
    onScroll: (event) => {
      scrollOffset.current = event.nativeEvent.contentOffset.y;
    },
  };
};
