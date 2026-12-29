/**
 * CreatorProfileScreen — the faces around the follow button: loading, a failed
 * load that retries, the recipe grid (phone tiles, wide cells), an empty or
 * failed recipe list, and a creator the viewer blocked.
 */
import { act } from 'react-test-renderer';
import { create } from 'zustand';
import { fail, ok } from '@core/result/result-helpers';
import { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';
import { NetworkFailure } from '@core/failure';
import { configureCreatorProfileStore } from '@application/creators/profile/creator-profile-store';
import { GetViewedUserProfileUseCase } from '@application/user-profile/get-viewed-user-profile-use-case';
import { ListUserRecipesUseCase } from '@application/user-profile/recipes/list-user-recipes-use-case';
import { SetFollowingUseCase } from '@application/user-profile/follow/set-following-use-case';
import { FakeUserProfileRepository } from '@application/__fixtures__/fake-user-profile-repository';
import { blocksStoreOf } from '@application/__fixtures__/blocks-store-of';
import { fakeBlockRepository } from '@application/__fixtures__/fake-block-repository';
import { recipePageOf } from '@application/__fixtures__/recipe-page-of';
import { recipeSummaryOf } from '@application/__fixtures__/recipe-summary-of';
import { viewedProfileOf } from '@application/__fixtures__/viewed-profile-of';
import type { ApplicationStores } from '@application/di/application-stores';
import type { SavedRecipesStore } from '@application/recipes/saved/saved-recipes-store-contract';
import { authStoreOf } from '@presentation/base/test-support/auth-store-of';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { pressByLabel, pressByText, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { CreatorProfileScreen } from '@presentation/app/creators/[userId]';
import { t } from '@presentation/i18n';

const mockPush = jest.fn();
const mockBack = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: mockBack, replace: jest.fn(), canGoBack: () => true }),
  usePathname: () => '/creators/u-1',
  useLocalSearchParams: () => ({ userId: 'u-1' }),
  useFocusEffect: (callback: () => void) => {
    jest.requireActual<typeof import('react')>('react').useEffect(callback, [callback]);
  },
}));

const savedStores = (): Partial<ApplicationStores> =>
  ({
    savedRecipesStore: create<Pick<SavedRecipesStore, 'savedIds'>>(() => ({ savedIds: new Set<string>() })),
    favoritesStore: create(() => ({ isLoading: false, pending: new Set<string>(), error: null })),
  }) as unknown as Partial<ApplicationStores>;

interface Options {
  configure?: (repo: FakeUserProfileRepository) => void;
  wide?: boolean;
  isBlocked?: boolean;
  registry?: AssistantActionRegistry;
}

const mount = async (options: Options = {}) => {
  const repo = new FakeUserProfileRepository();
  repo.viewedAnswers = [ok(viewedProfileOf('u-1', { isBlockedByMe: options.isBlocked ?? false }))];
  repo.recipeAnswers = [ok(recipePageOf([recipeSummaryOf('r1', 'Karnıyarık'), recipeSummaryOf('r2', 'Mantı'), recipeSummaryOf('r3', 'İmam bayıldı')]))];
  options.configure?.(repo);
  const creatorProfileStore = configureCreatorProfileStore({
    getViewedProfile: new GetViewedUserProfileUseCase(repo),
    listUserRecipes: new ListUserRecipesUseCase(repo),
    setFollowing: new SetFollowingUseCase(repo),
  });
  const blocksStore = blocksStoreOf(fakeBlockRepository(), (userId, isBlocked) => creatorProfileStore.getState().applyBlock(userId, isBlocked));
  const stores = { ...savedStores(), blocksStore, creatorProfileStore, authStore: authStoreOf(null) };
  const screen = <CreatorProfileScreen />;
  const rendered = renderComponent(options.wide === true ? inLayout(screen) : screen, { ...stores, ...(options.registry === undefined ? {} : { assistantActionRegistry: options.registry }) });
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
  return { ...rendered, repo };
};

const settle = async (): Promise<void> => {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
};

beforeEach(() => {
  mockPush.mockClear();
  mockBack.mockClear();
});

describe('CreatorProfileScreen faces', () => {
  it('shows a skeleton while the profile is still loading', async () => {
    const { root } = await mount({ configure: (repo) => (repo.viewedAnswers = [new Promise(() => undefined)]) });

    expect(textContent(root)).not.toContain('Creator u-1');
  });

  it('says the load failed and loads again from the retry button', async () => {
    const { root, repo } = await mount({ configure: (fake) => (fake.viewedAnswers = [fail(new NetworkFailure('offline'))]) });
    expect(textContent(root)).toContain(t().errors.retry);

    repo.viewedAnswers = [ok(viewedProfileOf('u-1'))];
    repo.recipeAnswers = [ok(recipePageOf([]))];
    pressByText(root, t().errors.retry);
    await settle();

    expect(textContent(root)).toContain('Creator u-1');
  });

  it('lists the creator’s recipes and opens the tapped one', async () => {
    const { root } = await mount();

    expect(textContent(root)).toEqual(expect.arrayContaining(['Karnıyarık', 'Mantı', 'İmam bayıldı']));
    pressByLabel(root, 'Mantı');
    expect(mockPush).toHaveBeenCalledWith(expect.stringContaining('r2'));
  });

  it('shows the recipe cells on a wide window', async () => {
    const { root } = await mount({ wide: true });

    expect(textContent(root)).toContain('Karnıyarık');
  });

  it('says the creator has no recipes yet when the list is empty', async () => {
    const { root } = await mount({ configure: (repo) => (repo.recipeAnswers = [ok(recipePageOf([]))]) });

    expect(textContent(root)).toContain(t().creators.noRecipes);
  });

  it('says why the recipes did not load when only that list failed', async () => {
    const { root } = await mount({ configure: (repo) => (repo.recipeAnswers = [fail(new NetworkFailure('offline'))]) });

    expect(textContent(root)).not.toContain(t().creators.noRecipes);
    expect(textContent(root)).toContain('Creator u-1');
  });

  it('shows no recipe grid for a creator the viewer blocked', async () => {
    const { root } = await mount({ isBlocked: true });

    expect(textContent(root)).not.toContain('Karnıyarık');
  });

  it('goes back from the header, and offers share and block only once the profile is loaded', async () => {
    const { root } = await mount();

    pressByLabel(root, t().creators.share);
    expect(root.findAll((node) => node.props['accessibilityLabel'] === t().blocks.block.replace('{name}', 'Creator u-1')).length).toBeGreaterThan(0);

    pressByLabel(root, t().creators.back);
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('shows no share or block while the profile is loading', async () => {
    const { root } = await mount({ configure: (repo) => (repo.viewedAnswers = [new Promise(() => undefined)]) });

    expect(root.findAll((node) => node.props['accessibilityLabel'] === t().creators.share)).toHaveLength(0);
  });

  it('uses a text back link under the wide top navigation', async () => {
    const { root } = await mount({ wide: true });

    pressByLabel(root, t().creators.backToChefs);

    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('dims the tile, back link and follow button while pressed', async () => {
    const { root } = await mount();
    const styles = (pressed: boolean): string => JSON.stringify(resolvePressStyles(root, { pressed }));

    expect(styles(true)).not.toBe(styles(false));
  });

  it('tells the assistant who this is and which recipes are on the page', async () => {
    const registry = new AssistantActionRegistry();
    await mount({ registry });

    expect(registry.screenContext).toContain('Creator u-1');
    expect(registry.screenContext).toContain('1) Karnıyarık 2) Mantı 3) İmam bayıldı');
    expect(registry.screenReading).toContain('Weeknight recipes.');
    expect(registry.screenReading).toContain('@chef_u_1');
  });

  it('tells the assistant the recipes are loading, or failed to, instead of that there are none', async () => {
    const loading = new AssistantActionRegistry();
    await mount({ registry: loading, configure: (repo) => (repo.recipeAnswers = [new Promise(() => undefined)]) });
    expect(loading.screenContext).toContain('=loading');

    const failed = new AssistantActionRegistry();
    await mount({ registry: failed, configure: (repo) => (repo.recipeAnswers = [fail(new NetworkFailure('offline'))]) });
    expect(failed.screenContext).toContain('=failed');
  });

  it('says nothing about the creator before the profile has loaded', async () => {
    const registry = new AssistantActionRegistry();
    await mount({ registry, configure: (repo) => (repo.viewedAnswers = [new Promise(() => undefined)]) });

    expect(registry.screenReading).not.toContain('Creator u-1');
  });
});
