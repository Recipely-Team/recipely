import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import type { ApplicationStores } from '@application/di/application-stores';
import type { GamesStore } from '@application/games/games-store-contract';
import { GamesAvailability } from '@application/games/games-availability';
import { GamesCatalogStatus } from '@application/games/games-catalog-status';
import { authStoreOf } from '@presentation/base/test-support/auth-store-of';
import { userOf } from '@presentation/base/test-support/user-of';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useGameLaunchUrl } from '@presentation/app/games/play/hooks/use-game-launch-url';

interface Launch {
  readonly token: string | null;
  readonly guestId: string | null;
}

const BASE = 'https://games.recipely.net/diner';

/** A games store whose `prepareLaunch` answers `launch`, recording each (game, signed-in) pair it was asked for. */
const setup = (launch: Launch, isSignedIn = false) => {
  const prepareLaunch = jest.fn(async (): Promise<Launch> => launch);
  const gamesStore = createStore<GamesStore>(() => ({
    availability: GamesAvailability.On,
    catalog: { status: GamesCatalogStatus.Loaded, games: [] },
    checkAvailability: async () => undefined,
    loadCatalog: async () => undefined,
    prepareLaunch,
  }));
  const authStore = authStoreOf(isSignedIn ? userOf() : null);
  return { prepareLaunch, stores: { gamesStore, authStore } as unknown as Partial<ApplicationStores> };
};

describe('useGameLaunchUrl', () => {
  it('is null and asks the store for nothing while the game or its base address is not known yet', async () => {
    const { prepareLaunch, stores } = setup({ token: 't', guestId: 'g' });
    const noGame = renderHookIn(() => useGameLaunchUrl(null, BASE), stores);
    const noBase = renderHookIn(() => useGameLaunchUrl('diner', null), stores);
    await act(async () => undefined);
    expect([noGame.current, noBase.current]).toEqual([null, null]);
    expect(prepareLaunch).not.toHaveBeenCalled();
  });

  it('puts the token and the guest id in the URL fragment, so no server or log ever sees them', async () => {
    const { stores } = setup({ token: 'abc', guestId: 'guest-1' }, true);
    const handle = renderHookIn(() => useGameLaunchUrl('diner', BASE), stores);
    await act(async () => undefined);
    expect(handle.current).toBe(`${BASE}/#t=abc&g=guest-1`);
  });

  it('a guest launch carries only the guest id', async () => {
    const { stores } = setup({ token: null, guestId: 'guest-1' });
    const handle = renderHookIn(() => useGameLaunchUrl('diner', BASE), stores);
    await act(async () => undefined);
    expect(handle.current).toBe(`${BASE}/#g=guest-1`);
  });

  it('a signed-in launch with no guest id carries only the token', async () => {
    const { stores } = setup({ token: 'abc', guestId: null }, true);
    const handle = renderHookIn(() => useGameLaunchUrl('diner', BASE), stores);
    await act(async () => undefined);
    expect(handle.current).toBe(`${BASE}/#t=abc`);
  });

  it('opens the bare address when the launch has neither a token nor a guest id', async () => {
    const { stores } = setup({ token: null, guestId: null });
    const handle = renderHookIn(() => useGameLaunchUrl('diner', BASE), stores);
    await act(async () => undefined);
    expect(handle.current).toBe(BASE);
  });

  it('percent-encodes a token that holds reserved characters, so it cannot split the fragment', async () => {
    const { stores } = setup({ token: 'a&b=c d', guestId: 'ğ/1' }, true);
    const handle = renderHookIn(() => useGameLaunchUrl('diner', BASE), stores);
    await act(async () => undefined);
    expect(handle.current).toBe(`${BASE}/#t=a%26b%3Dc%20d&g=%C4%9F%2F1`);
  });

  it('tells the store whether the user is signed in, so the token is only minted for them', async () => {
    const signedIn = setup({ token: 't', guestId: null }, true);
    const guest = setup({ token: null, guestId: 'g' });
    renderHookIn(() => useGameLaunchUrl('diner', BASE), signedIn.stores);
    renderHookIn(() => useGameLaunchUrl('diner', BASE), guest.stores);
    await act(async () => undefined);
    expect(signedIn.prepareLaunch).toHaveBeenCalledWith('diner', true);
    expect(guest.prepareLaunch).toHaveBeenCalledWith('diner', false);
  });

  it('drops a launch that answers after the screen unmounted, never writing into a gone component', async () => {
    let resolve: (launch: Launch) => void = () => undefined;
    const { prepareLaunch, stores } = setup({ token: null, guestId: null });
    prepareLaunch.mockImplementation(() => new Promise<Launch>((done) => (resolve = done)));
    const handle = renderHookIn(() => useGameLaunchUrl('diner', BASE), stores);
    handle.unmount();
    await act(async () => resolve({ token: 'late', guestId: null }));
    expect(handle.current).toBeNull();
  });
});
