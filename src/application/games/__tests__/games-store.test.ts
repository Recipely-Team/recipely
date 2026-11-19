import { ok } from '@core/result/result-helpers';
import { UnknownFailure } from '@core/failure';
import { GamesAvailability } from '@application/games/games-availability';
import { configureGamesStore } from '@application/games/games-store';
import { OpenGameSessionUseCase } from '@application/games/open-game-session-use-case';
import { GetGameGuestIdUseCase } from '@application/games/get-game-guest-id-use-case';
import type { GameSessionRepositoryInterface } from '@domain/games/game-session-repository-interface';
import type { PreferenceStoreInterface } from '@domain/storage/preference-store-interface';
import { GetGameCatalogUseCase } from '@application/games/get-game-catalog-use-case';
import { GamesCatalogStatus } from '@application/games/games-catalog-status';
import type { GameCatalogItem } from '@domain/games/game-catalog-item';
import type { Result } from '@core/result/result';
import type { Failure } from '@core/failure';

const prefs = (): PreferenceStoreInterface => {
  const m = new Map<string, string>();
  return { get: async (k) => ok(m.get(k) ?? null), set: async (k, v) => (m.set(k, v), ok(undefined)) } as PreferenceStoreInterface;
};
const sessions = (token: string | null): GameSessionRepositoryInterface => ({
  open: async () => (token === null ? { ok: false, failure: new UnknownFailure('down') } : ok({ token, expiresIn: 600 })),
});
const game = (id: string): GameCatalogItem => ({ id, url: `https://${id}.pages.dev`, orientation: 'portrait', coverUrl: `https://${id}.pages.dev/cover.jpg`, name: id, blurb: '', kind: '' });
const catalogOf = (...answers: Result<readonly GameCatalogItem[], Failure>[]): GetGameCatalogUseCase => {
  const queue = [...answers];
  return new GetGameCatalogUseCase({ list: async () => queue.shift() ?? ok([]) });
};
const store = (isOn: boolean, token: string | null = 'tok', p = prefs()) => {
  let n = 0;
  return configureGamesStore({
    isEnabled: () => Promise.resolve(isOn),
    openSession: new OpenGameSessionUseCase(sessions(token)),
    guestId: new GetGameGuestIdUseCase(p, () => `guest-${++n}`),
    catalog: catalogOf(),
  });
};

describe('games store', () => {
  it('asks the flag once and remembers the answer', async () => {
    const isEnabled = jest.fn().mockResolvedValue(true);
    const s = configureGamesStore({ isEnabled, openSession: new OpenGameSessionUseCase(sessions('t')), guestId: new GetGameGuestIdUseCase(prefs(), () => 'g'), catalog: catalogOf() });
    expect(s.getState().availability).toBe(GamesAvailability.Unknown);
    await Promise.all([s.getState().checkAvailability(), s.getState().checkAvailability()]);
    await s.getState().checkAvailability();
    expect(s.getState().availability).toBe(GamesAvailability.On);
    expect(isEnabled).toHaveBeenCalledTimes(1);
  });

  it('stays off when the flag is off', async () => {
    const s = store(false);
    await s.getState().checkAvailability();
    expect(s.getState().availability).toBe(GamesAvailability.Off);
  });

  it('opens a signed-in game with a token and the same guest id every time', async () => {
    const p = prefs();
    const s = store(true, 'tok', p);
    const first = await s.getState().prepareLaunch('chefs-diner', true);
    const again = await s.getState().prepareLaunch('chefs-diner', true);
    expect(first).toEqual({ token: 'tok', guestId: 'guest-1' });
    expect(again.guestId).toBe('guest-1');
  });

  it('opens as a guest when signed out or when the session cannot be opened', async () => {
    expect(await store(true).getState().prepareLaunch('chefs-diner', false)).toEqual({ token: null, guestId: 'guest-1' });
    expect(await store(true, null).getState().prepareLaunch('chefs-diner', true)).toEqual({ token: null, guestId: 'guest-1' });
  });

  it('lists the games the server catalogue holds — a new game appears without an app release', async () => {
    const s = configureGamesStore({ isEnabled: () => Promise.resolve(true), openSession: new OpenGameSessionUseCase(sessions('t')), guestId: new GetGameGuestIdUseCase(prefs(), () => 'g'), catalog: catalogOf(ok([game('tiny-diner')]), ok([game('tiny-diner'), game('brand-new')])) });
    expect(s.getState().catalog.status).toBe(GamesCatalogStatus.Loading);
    await s.getState().loadCatalog();
    expect(s.getState().catalog).toEqual({ status: GamesCatalogStatus.Loaded, games: [game('tiny-diner')] });
    await s.getState().loadCatalog();
    const c = s.getState().catalog;
    expect(c.status === GamesCatalogStatus.Loaded && c.games.map((g) => g.id)).toEqual(['tiny-diner', 'brand-new']);
  });

  it('keeps the games in hand when a refresh fails, and fails only with nothing to show', async () => {
    const down = { ok: false as const, failure: new UnknownFailure('down') };
    const s = configureGamesStore({ isEnabled: () => Promise.resolve(true), openSession: new OpenGameSessionUseCase(sessions('t')), guestId: new GetGameGuestIdUseCase(prefs(), () => 'g'), catalog: catalogOf(down, ok([game('a')]), down) });
    await s.getState().loadCatalog();
    expect(s.getState().catalog.status).toBe(GamesCatalogStatus.Failed);
    await s.getState().loadCatalog();
    await s.getState().loadCatalog();
    expect(s.getState().catalog).toEqual({ status: GamesCatalogStatus.Loaded, games: [game('a')] });
  });
});
