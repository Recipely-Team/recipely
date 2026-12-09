/**
 * The Games screen showed a spinner under its title while the catalogue
 * loaded, then the cards pushed in (owner, 2026-12-02: "games screen needs
 * shimmer too"). It now shows placeholder cards in the real columns.
 */
import { ActivityIndicator } from 'react-native';
import { createStore } from 'zustand/vanilla';
import { GamesScreen } from '@presentation/app/games/index';
import { GameCardSkeleton } from '@presentation/app/games/items/game-card-skeleton';
import { GamesMetrics } from '@presentation/app/games/model/games-metrics';
import { GamesCatalogStatus } from '@application/games/games-catalog-status';
import type { ApplicationStores } from '@application/di/application-stores';
import { renderComponent } from '@presentation/base/test-support/render-component';

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn(), push: jest.fn() }),
  useFocusEffect: () => undefined,
}));
jest.mock('@presentation/app/games/shared/use-open-game', () => ({ useOpenGame: () => jest.fn() }));

describe('the Games screen keeps its shape while it loads', () => {
  it('shows placeholder cards instead of a spinner', () => {
    const gamesStore = createStore(() => ({ catalog: { status: GamesCatalogStatus.Loading }, loadCatalog: async () => undefined }));
    const { root } = renderComponent(<GamesScreen />, { gamesStore } as unknown as Partial<ApplicationStores>);

    expect(root.findAllByType(ActivityIndicator)).toHaveLength(0);
    expect(root.findAllByType(GameCardSkeleton)).toHaveLength(GamesMetrics.skeletonRows);
  });
});
