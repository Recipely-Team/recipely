/** Profile's entry rows: each says where it goes, hides when its feature is off, and reflects its count. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { push: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, useFocusEffect: (cb: () => void) => cb() }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { configureCreatorStatsStore } from '@application/instagram/stats/creator-stats-store';
import { GetCreatorStatsUseCase } from '@application/instagram/stats/get-creator-stats-use-case';
import type { ApplicationStores } from '@application/di/application-stores';
import { GamesAvailability } from '@application/games/games-availability';
import { connectionOf } from '@application/instagram/__fixtures__/instagram-fixtures';
import { instagramStoreOf } from '@presentation/base/test-support/instagram-store-of';
import { gamesStoreOf } from '@presentation/base/test-support/games-store-of';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { pressByText, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { ProfileGamesRow } from '@presentation/app/profile/body/profile-games-row';
import { ProfileAutomationsRow } from '@presentation/app/profile/body/profile-automations-row';
import { ProfileShoppingListRow } from '@presentation/app/profile/body/profile-shopping-list-row';
import { ProfileChefRow } from '@presentation/app/profile/body/profile-chef-row';
import { ProfileActions } from '@presentation/app/profile/body/profile-actions';
import { RoutePaths } from '@presentation/base/constants';
import { opacities } from '@presentation/base/theme';
import { t } from '@presentation/i18n';

const flush = async (): Promise<void> => {
  await act(async () => undefined);
};

describe('ProfileGamesRow', () => {
  beforeEach(() => jest.clearAllMocks());

  it('renders nothing while the games flag is off', () => {
    const { root } = renderComponent(<ProfileGamesRow />, { gamesStore: gamesStoreOf(GamesAvailability.Off) });

    expect(textContent(root)).toHaveLength(0);
  });

  it('opens the games hub when the flag is on', () => {
    const { root } = renderComponent(<ProfileGamesRow />, { gamesStore: gamesStoreOf(GamesAvailability.On) });

    pressByText(root, t().games.rowTitle);

    expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.games);
    const [pressed] = resolvePressStyles(root, { pressed: true });
    expect(flatStyle(pressed).opacity).toBe(opacities.pressed);
  });
});

describe('ProfileAutomationsRow', () => {
  beforeEach(() => jest.clearAllMocks());
  const mount = async (overrides: Parameters<typeof connectionOf>[0]): Promise<ReturnType<typeof renderComponent>> => {
    const { store, repo } = instagramStoreOf(connectionOf(overrides));
    const creatorStatsStore = configureCreatorStatsStore({ getStats: new GetCreatorStatsUseCase(repo) });
    const view = renderComponent(<ProfileAutomationsRow />, { instagramStore: store, creatorStatsStore } as unknown as Partial<ApplicationStores>);
    await flush();
    return view;
  };

  it('shows nothing for an account without a linked Instagram', async () => {
    const { root } = await mount({ connected: false, status: null });

    expect(textContent(root)).not.toContain(t().instagram.profileEntry);
  });

  it('shows nothing where the feature is unavailable', async () => {
    const { root } = await mount({ available: false, connected: false, status: null });

    expect(textContent(root)).toHaveLength(0);
  });

  it('opens automations for a linked account and says what they do', async () => {
    const { root } = await mount({ status: 'active' });

    expect(textContent(root)).toContain(t().instagram.automationsSub);
    pressByText(root, t().instagram.profileEntry);
    expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.automations);
  });

  it('says Paused once the Instagram link has expired', async () => {
    const { root } = await mount({ status: 'expired' });

    expect(textContent(root)).toContain(t().instagram.profileEntryPaused);
    expect(textContent(root)).not.toContain(t().instagram.automationsSub);
  });
});

describe('ProfileShoppingListRow', () => {
  beforeEach(() => jest.clearAllMocks());
  const mount = (toBuy: number | null): { root: ReturnType<typeof renderComponent>['root']; loadToBuy: jest.Mock } => {
    const loadToBuy = jest.fn(async () => undefined);
    const shoppingListStore = createStore(() => ({ toBuy, loadToBuy }));
    const { root } = renderComponent(<ProfileShoppingListRow />, { shoppingListStore } as unknown as Partial<ApplicationStores>);
    return { root, loadToBuy };
  };

  it.each([
    [null, () => t().shopping.entrySub],
    [0, () => t().shopping.listEmptyShort],
    [7, () => t().shopping.toBuyCount.replace('{n}', '7')],
  ])('describes %s items to buy in words', (toBuy, expected) => {
    const { root } = mount(toBuy);

    expect(textContent(root)).toContain(expected());
  });

  it('loads the count on mount and opens the shopping list on tap', () => {
    const { root, loadToBuy } = mount(3);

    expect(loadToBuy).toHaveBeenCalledTimes(1);
    pressByText(root, t().shopping.entry);
    expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.shoppingList);
    const [pressed] = resolvePressStyles(root, { pressed: true });
    expect(flatStyle(pressed).opacity).toBe(opacities.pressed);
  });
});

describe('ProfileChefRow', () => {
  it('opens the chef wardrobe and dims while pressed', () => {
    mockRouter.push.mockClear();
    const { root } = renderComponent(<ProfileChefRow />);

    pressByText(root, t().chef.rowTitle);

    expect(mockRouter.push).toHaveBeenCalledWith(RoutePaths.chef);
    const [pressed] = resolvePressStyles(root, { pressed: true });
    expect(flatStyle(pressed).opacity).toBe(opacities.pressed);
  });
});

describe('ProfileActions', () => {
  it('edits the profile on tap and dims the button while pressed', () => {
    const onEditProfile = jest.fn();
    const { root } = renderComponent(<ProfileActions onEditProfile={onEditProfile} />);

    pressByText(root, t().profile.editProfile);

    expect(onEditProfile).toHaveBeenCalledTimes(1);
    const [pressed] = resolvePressStyles(root, { pressed: true });
    const [idle] = resolvePressStyles(root, {});
    expect(flatStyle(pressed).opacity).toBe(opacities.pressedSubtle);
    expect(flatStyle(idle).opacity).toBeUndefined();
  });
});
