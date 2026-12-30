/** Changing the language left recipes, open ones above all, in the old language (2026-12-30). */
import type { Container } from '@core/di/container';
import { registerApplication } from '@application/di/register';
import { createRereadInNewLanguage } from '@application/di/create-reread-in-new-language';
import { getLocaleService } from '@application/i18n/get-locale-service';

/** What each store re-reads through. `state` says it has loaded something. */
const REREAD: Readonly<Record<string, { state: Record<string, unknown>; by: string }>> = {
  taxonomyStore: { state: {}, by: 'reload' },
  recipeListStore: { state: {}, by: 'reread' },
  trendingRecipesStore: { state: {}, by: 'reread' },
  recipeAuthoringStore: { state: {}, by: 'clear' },
  recipeDetailStore: { state: {}, by: 'reread' },
  savedRecipesStore: { state: {}, by: 'reread' },
  likedRecipesStore: { state: { liked: { status: 'loaded' } }, by: 'loadLiked' },
  myRecipesStore: { state: { mine: { status: 'loaded' } }, by: 'loadMine' },
  recipeListSearchStore: { state: { listId: 'saved' }, by: 'refresh' },
  collectionPageStore: { state: { collectionId: 'c1' }, by: 'open' },
  creatorProfileStore: { state: {}, by: 'refresh' },
  mealPlanStore: { state: {}, by: 'reread' },
  foodCatalogStore: { state: {}, by: 'reread' },
  foodSearchStore: { state: {}, by: 'reread' },
  launchCampaignStore: { state: {}, by: 'reread' },
};

/** Nothing the server wrote in the reader's language: their own words, numbers, settings, or read afresh on every focus. */
const OTHER_STORES: readonly string[] = [
  'aiLimitStore', 'appVersionStore', 'assistantSessionStore', 'automationsStore', 'blocksStore', 'chefStore', 'collectionsStore',
  'commentsStore', 'cookedPhotosStore', 'creatorStatsStore', 'creatorsStore', 'diaryStore', 'dietStore', 'dmArrivalStore', 'draftsStore',
  'favoritesStore', 'feedbackStore', 'fileImportStore', 'fridgeStore', 'gamesStore', 'householdStore', 'importJobStore', 'instagramStore',
  'likesStore', 'notificationBannerStore', 'notificationsStore', 'onboardingStore', 'portionChoiceStore', 'premiumStore',
  'recipeNoteStore', 'recipePublishingStore', 'saveToStore', 'shoppingListStore', 'stepProgressStore', 'userProfileStore',
];

const inert = (): unknown =>
  new Proxy(() => undefined, { get: (_target, key) => (key === 'then' ? undefined : inert()), apply: () => inert() });
const inertContainer = { has: () => true, resolve: () => inert(), register: () => undefined } as unknown as Container;

type Stores = Parameters<typeof createRereadInNewLanguage>[0];

const recording = (isLoaded: boolean) => {
  const calls: string[] = [];
  const stores = Object.fromEntries(
    Object.entries(REREAD).map(([key, { state, by }]) => {
      const idle = Object.fromEntries(Object.keys(state).map((field) => [field, field.endsWith('Id') ? null : { status: 'idle' }]));
      return [key, { getState: () => ({ ...(isLoaded ? state : idle), [by]: async () => void calls.push(key) }) }];
    }),
  );
  return { calls, stores: stores as unknown as Stores };
};

describe('a language switch', () => {
  it('reads again every store holding the server’s words', () => {
    const { calls, stores } = recording(true);
    createRereadInNewLanguage(stores)();
    expect(calls.sort()).toEqual(Object.keys(REREAD).sort());
  });

  it('asks for no list the reader has not opened', () => {
    const { calls, stores } = recording(false);
    createRereadInNewLanguage(stores)();
    for (const key of ['likedRecipesStore', 'myRecipesStore', 'recipeListSearchStore', 'collectionPageStore']) {
      expect(calls).not.toContain(key);
    }
  });

  // A new store lands here first: decide whether it holds text the server localizes.
  it('knows every store of the app', () => {
    const { authStore: _authStore, ...stores } = registerApplication(inertContainer);
    const names = Object.keys(stores).filter((key) => key.endsWith('Store'));
    expect(names.filter((name) => REREAD[name] === undefined && !OTHER_STORES.includes(name))).toEqual([]);
  });

  it('is what choosing another language in Settings sets off', async () => {
    const stores = registerApplication(inertContainer);
    stores.recipeAuthoringStore.setState({ localRecipes: [{ id: 'just-created' }] as never });
    getLocaleService().setLocale('ar');
    expect(stores.recipeAuthoringStore.getState().localRecipes).toEqual([]);
    getLocaleService().setLocale('en');
  });
});
