/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) };
let mockGameParam: string | undefined = 'tiny-diner';
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, useLocalSearchParams: () => ({ game: mockGameParam }) }));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn(async () => undefined),
  impactAsync: jest.fn(async () => undefined),
  NotificationFeedbackType: { Success: 'success', Error: 'error' },
  ImpactFeedbackStyle: { Light: 'light' },
}));
const mockOrientation = jest.fn();
jest.mock('@presentation/app/games/play/hooks/use-game-orientation', () => ({ useGameOrientation: (o: string) => mockOrientation(o) }));
jest.mock('@presentation/app/games/play/body/game-frame', () => ({
  GameFrame: (): null => null,
}));

import * as Haptics from 'expo-haptics';
import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import type { ApplicationStores } from '@application/di/application-stores';
import { GamesCatalogStatus } from '@application/games/games-catalog-status';
import type { GamesStore } from '@application/games/games-store-contract';
import { GamesAvailability } from '@application/games/games-availability';
import { GameOrientation } from '@domain/games/game-orientation';
import type { GameCatalogItem } from '@domain/games/game-catalog-item';
import { authStoreOf } from '@presentation/base/test-support/auth-store-of';
import { userOf } from '@presentation/base/test-support/user-of';
import { pressByLabel, pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';

import { GamePlayScreen } from '@presentation/app/games/play';
import { GameFrame } from '@presentation/app/games/play/body/game-frame';
import { GamesMetrics } from '@presentation/app/games/model/games-metrics';
import { RoutePaths } from '@presentation/base/constants';
import { t } from '@presentation/i18n';

const GAME: GameCatalogItem = {
  id: 'tiny-diner',
  url: 'https://diner.example.net',
  orientation: GameOrientation.Landscape,
  coverUrl: 'https://diner.example.net/cover.png',
  name: 'Tiny Diner',
  blurb: 'Serve the queue',
  kind: 'arcade',
};

type FrameProps = Parameters<typeof GameFrame>[0];

const gamesStoreWith = (catalog: GamesStore['catalog'], overrides: Partial<GamesStore> = {}): GamesStore & { loadCatalog: jest.Mock } => ({
  availability: GamesAvailability.On,
  catalog,
  checkAvailability: async () => undefined,
  loadCatalog: jest.fn(async () => undefined),
  prepareLaunch: jest.fn(async () => ({ token: 'tok en', guestId: 'guest-1' })),
  ...overrides,
}) as GamesStore & { loadCatalog: jest.Mock };

const mount = (state: GamesStore, signedIn = false): ReturnType<typeof renderComponent> =>
  renderComponent(<GamePlayScreen />, {
    gamesStore: createStore(() => state),
    authStore: authStoreOf(signedIn ? userOf('Ada') : null),
  } as unknown as Partial<ApplicationStores>);

const frameOf = (root: ReturnType<typeof renderComponent>['root']): FrameProps => root.findByType(GameFrame).props as unknown as FrameProps;
const flush = async (): Promise<void> => {
  await act(async () => undefined);
};

describe('GamePlayScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGameParam = 'tiny-diner';
    mockRouter.canGoBack.mockReturnValue(true);
  });
  afterEach(() => jest.useRealTimers());

  it('opens the game at its own origin with the token and guest id in the fragment', async () => {
    const { root } = mount(gamesStoreWith({ status: GamesCatalogStatus.Loaded, games: [GAME] }), true);
    await flush();

    expect(frameOf(root).url).toBe('https://diner.example.net/#t=tok%20en&g=guest-1');
    expect(textContent(root)).toContain(t().games.loading);
    expect(mockOrientation).toHaveBeenLastCalledWith(GameOrientation.Landscape);
  });

  it('passes the signed-in player name, and a null name for a guest, in the launch payload', async () => {
    const signedIn = mount(gamesStoreWith({ status: GamesCatalogStatus.Loaded, games: [GAME] }), true);
    const guest = mount(gamesStoreWith({ status: GamesCatalogStatus.Loaded, games: [GAME] }), false);
    await flush();

    expect(frameOf(signedIn.root).launch['player']).toEqual({ name: 'Ada' });
    expect(frameOf(guest.root).launch['player']).toEqual({ name: null });
    expect(frameOf(guest.root).launch['gameId']).toBe('tiny-diner');
  });

  it('loads the catalogue when the screen was opened from a link before the hub', () => {
    const store = gamesStoreWith({ status: GamesCatalogStatus.Loading });
    mount(store);

    expect(store.loadCatalog).toHaveBeenCalledTimes(1);
  });

  it('hides the cover once the game says it is ready', async () => {
    const { root } = mount(gamesStoreWith({ status: GamesCatalogStatus.Loaded, games: [GAME] }));
    await flush();

    act(() => frameOf(root).onMessage({ type: 'ready' }));

    expect(textContent(root)).not.toContain(t().games.loading);
    expect(textContent(root)).not.toContain(t().games.offline);
  });

  it('shows the offline retry for a game missing from the catalogue', () => {
    mockGameParam = 'unknown-game';
    const { root } = mount(gamesStoreWith({ status: GamesCatalogStatus.Loaded, games: [GAME] }));

    expect(textContent(root)).toContain(t().games.offline);
    expect(root.findAllByType(GameFrame)).toHaveLength(0);
  });

  it('retries a failed catalogue by loading it again', () => {
    const store = gamesStoreWith({ status: GamesCatalogStatus.Failed });
    const { root } = mount(store);
    store.loadCatalog.mockClear();

    pressByText(root, t().games.retry);

    expect(store.loadCatalog).toHaveBeenCalledTimes(1);
  });

  it('shows the retry when the game fails to load, and reloads the frame on retry', async () => {
    const { root } = mount(gamesStoreWith({ status: GamesCatalogStatus.Loaded, games: [GAME] }));
    await flush();
    const before = root.findByType(GameFrame).props['reloadKey'];

    act(() => frameOf(root).onLoadError());
    expect(textContent(root)).toContain(t().games.offline);
    pressByText(root, t().games.retry);

    expect(root.findByType(GameFrame).props['reloadKey']).toBe((before as number) + 1);
    expect(textContent(root)).toContain(t().games.loading);
  });

  it('gives up on a game that never says ready after the load timeout', async () => {
    jest.useFakeTimers();
    const { root } = mount(gamesStoreWith({ status: GamesCatalogStatus.Loaded, games: [GAME] }));
    await flush();

    act(() => jest.advanceTimersByTime(GamesMetrics.loadTimeoutMs));

    expect(textContent(root)).toContain(t().games.offline);
  });

  it('closes by going back, or to the games hub when there is nothing to go back to', async () => {
    const { root } = mount(gamesStoreWith({ status: GamesCatalogStatus.Loaded, games: [GAME] }));
    await flush();

    pressByLabel(root, t().games.close);
    expect(mockRouter.back).toHaveBeenCalledTimes(1);

    mockRouter.canGoBack.mockReturnValue(false);
    act(() => frameOf(root).onMessage({ type: 'exit' }));
    expect(mockRouter.replace).toHaveBeenCalledWith(RoutePaths.games);
  });

  it.each([
    ['success', Haptics.notificationAsync, 'success'],
    ['fail', Haptics.notificationAsync, 'error'],
    ['tap', Haptics.impactAsync, 'light'],
  ])('answers a %s haptic request with the matching feedback', async (pattern, fn, expected) => {
    const { root } = mount(gamesStoreWith({ status: GamesCatalogStatus.Loaded, games: [GAME] }));
    await flush();

    act(() => frameOf(root).onMessage({ type: 'haptic', pattern }));

    expect(fn).toHaveBeenCalledWith(expected);
  });

  it('ignores a score submission it has no screen for', async () => {
    const { root } = mount(gamesStoreWith({ status: GamesCatalogStatus.Loaded, games: [GAME] }));
    await flush();

    act(() => frameOf(root).onMessage({ type: 'score.submit' }));

    expect(textContent(root)).toContain(t().games.loading);
    expect(mockRouter.back).not.toHaveBeenCalled();
  });

  it('keeps a portrait default and no frame while no game is chosen yet', () => {
    mockGameParam = undefined;
    mount(gamesStoreWith({ status: GamesCatalogStatus.Loading }));

    expect(mockOrientation).toHaveBeenLastCalledWith('portrait');
  });
});
