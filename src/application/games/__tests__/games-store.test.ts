import { GamesAvailability } from '@application/games/games-availability';
import { configureGamesStore } from '@application/games/games-store';

describe('games store', () => {
  it('asks the flag once and remembers the answer', async () => {
    const isEnabled = jest.fn().mockResolvedValue(true);
    const store = configureGamesStore({ isEnabled });
    expect(store.getState().availability).toBe(GamesAvailability.Unknown);
    await Promise.all([store.getState().checkAvailability(), store.getState().checkAvailability()]);
    await store.getState().checkAvailability();
    expect(store.getState().availability).toBe(GamesAvailability.On);
    expect(isEnabled).toHaveBeenCalledTimes(1);
  });

  it('stays off when the flag is off', async () => {
    const store = configureGamesStore({ isEnabled: () => Promise.resolve(false) });
    await store.getState().checkAvailability();
    expect(store.getState().availability).toBe(GamesAvailability.Off);
  });
});
