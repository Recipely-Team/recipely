import { cookingSessionStore } from '@application/recipes/cooking/cooking-session-store';
import type { ApplicationStores } from '@application/di/application-stores';

/**
 * **Session reset** — the one list of user-scoped stores that sign-out, account deletion and
 * session expiry wipe.
 *
 * @remarks
 * - **Guarded:** `register-application.test.ts` fails when a store exposing `clear` / `reset`
 *   is neither listed here nor named public in that test.
 * - **Public stores stay:** the feed, trending, taxonomy, creators strip, the feedback form and
 *   other viewer-independent stores survive sign-out.
 */
export const createClearSessionCaches = (stores: Omit<ApplicationStores, 'authStore'>): (() => void) => () => {
  stores.savedRecipesStore.getState().clear();
  stores.likedRecipesStore.getState().clear();
  stores.commentsStore.getState().clear();
  stores.cookedPhotosStore.getState().clear();
  stores.blocksStore.getState().clear();
  stores.collectionsStore.getState().clear();
  stores.saveToStore.getState().clear();
  stores.collectionPageStore.getState().clear();
  stores.recipeListSearchStore.getState().clear();
  stores.likesStore.getState().clear();
  stores.householdStore.getState().clear();
  stores.shoppingListStore.getState().clear();
  stores.mealPlanStore.getState().clear();
  stores.recipeDetailStore.getState().clear();
  stores.recipeNoteStore.getState().clear();
  stores.stepProgressStore.getState().clear();
  stores.portionChoiceStore.getState().clear();
  stores.notificationsStore.getState().clear();
  stores.notificationBannerStore.getState().clear();
  stores.recipeAuthoringStore.getState().clear();
  stores.myRecipesStore.getState().clear();
  stores.draftsStore.getState().clear();
  stores.diaryStore.getState().clear();
  stores.foodSearchStore.getState().clear();
  stores.foodCatalogStore.getState().clear();
  stores.instagramStore.getState().clear();
  stores.automationsStore.getState().clear();
  stores.creatorStatsStore.getState().clear();
  stores.importJobStore.getState().clear();
  stores.fileImportStore.getState().clear();
  stores.userProfileStore.getState().reset();
  stores.creatorProfileStore.getState().clear();
  stores.assistantSessionStore.getState().reset();
  stores.premiumStore.getState().clear();
  stores.chefStore.getState().clear();
  cookingSessionStore.getState().clear();
};
