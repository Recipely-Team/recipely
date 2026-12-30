import type { ApplicationStores } from '@application/di/application-stores';
import { StoreStatus } from '@application/store/store-status';

/**
 * **Language switch** — the one list of stores holding text the server wrote in the reader's language.
 *
 * @remarks
 * - **Every one that has loaded asks again at once**, so by the time the reader leaves Settings their recipes are
 *   already in the new language. Screens used to do this one by one; the recipe page and cook mode did not, and
 *   an open recipe stayed in the old language.
 * - **In place**: rows stay until the new ones land, and a failed read keeps them.
 * - **Recipes just created here are forgotten**, not re-read: the copy kept on the device is in the language it was
 *   written in, and the page then reads the server's.
 * - **Not here**: the reader's own words (notes, drafts, shopping items) are nobody's to translate.
 */
export const createRereadInNewLanguage = (stores: Omit<ApplicationStores, 'authStore'>): (() => void) => () => {
  void stores.taxonomyStore.getState().reload();
  void stores.recipeListStore.getState().reread();
  void stores.trendingRecipesStore.getState().reread();
  stores.recipeAuthoringStore.getState().clear();
  void stores.recipeDetailStore.getState().reread();
  void stores.savedRecipesStore.getState().reread();
  if (stores.likedRecipesStore.getState().liked.status !== StoreStatus.Idle) void stores.likedRecipesStore.getState().loadLiked();
  if (stores.myRecipesStore.getState().mine.status !== StoreStatus.Idle) void stores.myRecipesStore.getState().loadMine();
  if (stores.recipeListSearchStore.getState().listId !== null) void stores.recipeListSearchStore.getState().refresh();
  const { collectionId, open } = stores.collectionPageStore.getState();
  if (collectionId !== null) void open(collectionId);
  void stores.creatorProfileStore.getState().refresh();
  void stores.mealPlanStore.getState().reread();
  void stores.foodCatalogStore.getState().reread();
  void stores.foodSearchStore.getState().reread();
  void stores.launchCampaignStore.getState().reread();
};
