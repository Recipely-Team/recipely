/** The Games hub: cards in one column on a phone and two on a wide window, each state of the catalogue, and the way out. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { back: jest.fn(), replace: jest.fn(), push: jest.fn(), canGoBack: jest.fn(() => true) };
const mockOpenGame = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, useFocusEffect: (cb: () => void) => cb() }));
jest.mock('@presentation/app/games/shared/use-open-game', () => ({ useOpenGame: () => mockOpenGame }));

import { createStore } from 'zustand/vanilla';
import type { ApplicationStores } from '@application/di/application-stores';
import { GamesCatalogStatus } from '@application/games/games-catalog-status';
import type { GamesStore } from '@application/games/games-store-contract';
import { GameOrientation } from '@domain/games/game-orientation';
import type { GameCatalogItem } from '@domain/games/game-catalog-item';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { pressByLabel, pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { GamesScreen } from '@presentation/app/games';
import { GameCard } from '@presentation/app/games/items/game-card';
import { RoutePaths } from '@presentation/base/constants';
import { t } from '@presentation/i18n';

const game = (id: string): GameCatalogItem => ({
  id,
  url: `https://${id}.example.net`,
  orientation: GameOrientation.Portrait,
  coverUrl: `https://${id}.example.net/cover.png`,
  name: `Game ${id}`,
  blurb: `Blurb ${id}`,
  kind: 'arcade',
});

const mount = (catalog: GamesStore['catalog'], wide = false): { root: ReturnType<typeof renderComponent>['root']; loadCatalog: jest.Mock } => {
  const loadCatalog = jest.fn(async () => undefined);
  const gamesStore = createStore(() => ({ catalog, loadCatalog }));
  const element = wide ? inLayout(<GamesScreen />) : <GamesScreen />;
  const { root } = renderComponent(element, { gamesStore } as unknown as Partial<ApplicationStores>);
  return { root, loadCatalog };
};

const rowsOf = (root: ReturnType<typeof renderComponent>['root']): number =>
  new Set(root.findAllByType(GameCard).map((card) => card.parent?.parent)).size;

describe('GamesScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRouter.canGoBack.mockReturnValue(true);
  });

  it('refreshes the catalogue every time the hub comes into focus', () => {
    const { loadCatalog } = mount({ status: GamesCatalogStatus.Loaded, games: [] });

    expect(loadCatalog).toHaveBeenCalledTimes(1);
  });

  it('lists each game as a card and opens the tapped one', () => {
    const { root } = mount({ status: GamesCatalogStatus.Loaded, games: [game('a'), game('b')] });

    expect(root.findAllByType(GameCard)).toHaveLength(2);
    pressByLabel(root, `${t().games.play}: Game b. Blurb b`);

    expect(mockOpenGame).toHaveBeenCalledWith('b');
  });

  it('puts three games in three rows on a phone and in two rows on a wide window', () => {
    const games = [game('a'), game('b'), game('c')];
    const phone = mount({ status: GamesCatalogStatus.Loaded, games });
    const wide = mount({ status: GamesCatalogStatus.Loaded, games }, true);

    expect(rowsOf(phone.root)).toBe(3);
    expect(rowsOf(wide.root)).toBe(2);
  });

  it('says there are no games when the catalogue is empty', () => {
    const { root } = mount({ status: GamesCatalogStatus.Loaded, games: [] });

    expect(textContent(root)).toContain(t().games.empty);
  });

  it('offers a retry when the catalogue failed and loads it again on tap', () => {
    const { root, loadCatalog } = mount({ status: GamesCatalogStatus.Failed });
    expect(textContent(root)).toContain(t().games.offline);
    loadCatalog.mockClear();

    pressByText(root, t().games.retry);

    expect(loadCatalog).toHaveBeenCalledTimes(1);
  });

  it('shows neither an empty message nor a retry while loading', () => {
    const { root } = mount({ status: GamesCatalogStatus.Loading });

    expect(textContent(root)).not.toContain(t().games.empty);
    expect(textContent(root)).not.toContain(t().games.offline);
  });

  it('goes back, or to the profile when the hub was opened directly', () => {
    const { root } = mount({ status: GamesCatalogStatus.Loaded, games: [] });

    pressByLabel(root, t().games.back);
    expect(mockRouter.back).toHaveBeenCalledTimes(1);

    mockRouter.canGoBack.mockReturnValue(false);
    pressByLabel(root, t().games.back);
    expect(mockRouter.replace).toHaveBeenCalledWith(RoutePaths.profile);
  });
});
