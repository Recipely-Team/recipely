import type { Container } from '@core/di/container';
import type { ApplicationStores } from '@application/di/application-stores';
import { registerRecipes } from '@application/di/features/register-recipes';
import { registerLikes } from '@application/di/features/community/register-likes';
import { registerDrafts } from '@application/di/features/register-drafts';
import { registerDiary } from '@application/di/features/register-diary';
import { registerInstagram } from '@application/di/features/register-instagram';
import { registerComments } from '@application/di/features/community/register-comments';
import { registerHousehold } from '@application/di/features/community/register-household';
import { registerBlocks } from '@application/di/features/community/register-blocks';
import { registerCollections } from '@application/di/features/register-collections';
import { registerCookedPhotos } from '@application/di/features/community/register-cooked-photos';
import { registerMisc } from '@application/di/features/register-misc';
import { registerShopping } from '@application/di/features/register-shopping';
import { registerMealPlan } from '@application/di/features/register-meal-plan';
import { registerFridge } from '@application/di/features/register-fridge';
import { configureGamesStore } from '@application/games/games-store';
import { OpenGameSessionUseCase } from '@application/games/open-game-session-use-case';
import { GetGameCatalogUseCase } from '@application/games/get-game-catalog-use-case';
import type { GameCatalogRepositoryInterface } from '@domain/games/game-catalog-repository-interface';
import { GetGameGuestIdUseCase } from '@application/games/get-game-guest-id-use-case';
import type { GameSessionRepositoryInterface } from '@domain/games/game-session-repository-interface';
import type { PreferenceStoreInterface } from '@domain/storage/preference-store-interface';
import { TOKENS } from '@application/di/tokens';
import { FeatureFlagName } from '@application/config/feature-flag-name';
import type { FeatureFlagResolver } from '@application/config/feature-flag-resolver';
import { registerPremium } from '@application/di/features/register-premium';
import { registerChef } from '@application/di/features/register-chef';
import { registerCreators } from '@application/di/features/register-creators';
import { registerListSearch } from '@application/di/features/register-list-search';
import { registerAssistant } from '@application/di/features/register-assistant';
import { registerAuth } from '@application/di/features/register-auth';
import { getLocaleService } from '@application/i18n/get-locale-service';
import { createRereadInNewLanguage } from '@application/di/create-reread-in-new-language';
import { createClearSessionCaches } from '@application/di/create-clear-session-caches';

/**
 * **Application composition** — builds every feature's stores (`di/features/register-*.ts`)
 * and assembles the `ApplicationStores` bundle the presentation layer reads.
 *
 * @remarks
 * - **Order:** the auth store is built last, over `createClearSessionCaches(features)`, so
 *   sign-out / delete / expiry wipe every user-scoped store in one place.
 * - **A language switch** re-reads what the server wrote, through `createRereadInNewLanguage(features)`.
 */
export const registerApplication = (container: Container): ApplicationStores => {
  const recipes = registerRecipes(container);
  const likes = registerLikes(container);
  const drafts = registerDrafts(container);
  const diary = registerDiary(container);
  const instagram = registerInstagram(container);
  const comments = registerComments(container);
  const cookedPhotos = registerCookedPhotos(container);
  const misc = registerMisc(container);
  const shopping = registerShopping(container);
  const mealPlan = registerMealPlan(container);
  const fridge = registerFridge(container);
  // The Games hub is only a flag for now; it gets its own feature file when it grows.
  const flags = container.resolve<FeatureFlagResolver>(TOKENS.FeatureFlagResolver);
  const games = {
    gamesStore: configureGamesStore({
      isEnabled: () => flags.isOn(FeatureFlagName.Games),
      openSession: new OpenGameSessionUseCase(container.resolve<GameSessionRepositoryInterface>(TOKENS.GameSessionRepository)),
      catalog: new GetGameCatalogUseCase(container.resolve<GameCatalogRepositoryInterface>(TOKENS.GameCatalogRepository)),
      guestId: new GetGameGuestIdUseCase(container.resolve<PreferenceStoreInterface>(TOKENS.PreferenceStore), container.resolve<() => string>(TOKENS.RandomId)),
    }),
  };
  const premium = registerPremium(container);
  const chef = registerChef(container);
  const creators = registerCreators(container);
  const household = registerHousehold(container, { ...shopping, ...mealPlan });
  const blocks = registerBlocks(container, { ...comments, ...cookedPhotos, ...creators });
  const collections = registerCollections(container, recipes);
  const listSearch = registerListSearch(container, recipes);
  const assistant = registerAssistant(container);
  const features = {
    ...assistant,
    ...recipes,
    ...likes,
    ...drafts,
    ...comments,
    ...cookedPhotos,
    ...blocks,
    ...household,
    ...collections,
    ...listSearch,
    ...misc,
    ...shopping,
    ...mealPlan,
    ...fridge,
    ...games,
    ...premium,
    ...chef,
    ...creators,
    ...diary,
    ...instagram,
  };
  const authStore = registerAuth(container, {
    savedRecipesStore: recipes.savedRecipesStore,
    loadFavoritesUseCase: recipes.loadFavoritesUseCase,
    clearSessionCaches: createClearSessionCaches(features),
  });
  getLocaleService().onSwitch(createRereadInNewLanguage(features));
  return { ...features, authStore };
};
