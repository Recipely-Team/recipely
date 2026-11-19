import { ok } from '@core/result/result-helpers';
import { UnknownFailure } from '@core/failure';
import { GamesAvailability } from '@application/games/games-availability';
import { configureGamesStore } from '@application/games/games-store';
import { OpenGameSessionUseCase } from '@application/games/open-game-session-use-case';
import { GetGameGuestIdUseCase } from '@application/games/get-game-guest-id-use-case';
import type { GameSessionRepositoryInterface } from '@domain/games/game-session-repository-interface';
import type { PreferenceStoreInterface } from '@domain/storage/preference-store-interface';

const prefs = (): PreferenceStoreInterface => {
  const m = new Map<string, string>();
  return { get: async (k) => ok(m.get(k) ?? null), set: async (k, v) => (m.set(k, v), ok(undefined)) } as PreferenceStoreInterface;
};
const sessions = (token: string | null): GameSessionRepositoryInterface => ({
  open: async () => (token === null ? { ok: false, failure: new UnknownFailure('down') } : ok({ token, expiresIn: 600 })),
});
const store = (isOn: boolean, token: string | null = 'tok', p = prefs()) => {
  let n = 0;
  return configureGamesStore({
    isEnabled: () => Promise.resolve(isOn),
    openSession: new OpenGameSessionUseCase(sessions(token)),
    guestId: new GetGameGuestIdUseCase(p, () => `guest-${++n}`),
  });
};

describe('games store', () => {
  it('asks the flag once and remembers the answer', async () => {
    const isEnabled = jest.fn().mockResolvedValue(true);
    const s = configureGamesStore({ isEnabled, openSession: new OpenGameSessionUseCase(sessions('t')), guestId: new GetGameGuestIdUseCase(prefs(), () => 'g') });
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
});
