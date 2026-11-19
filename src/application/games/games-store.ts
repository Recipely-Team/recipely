import { createStore } from 'zustand/vanilla';
import type { StoreApi } from 'zustand/vanilla';
import { GamesAvailability } from '@application/games/games-availability';
import type { GamesStore } from '@application/games/games-store-contract';
import type { OpenGameSessionUseCase } from '@application/games/open-game-session-use-case';
import type { GetGameGuestIdUseCase } from '@application/games/get-game-guest-id-use-case';

interface GamesStoreDeps {
  /** The `games` flag (admin override, else build value). */
  isEnabled: () => Promise<boolean>;
  openSession: OpenGameSessionUseCase;
  guestId: GetGameGuestIdUseCase;
}

/**
 * **Games hub** — whether the hub is on, and what a game opens with (a Recipely game token when
 * signed in, the device's guest id always). The games are independent systems on their own origins.
 *
 * @remarks
 * - **Not user-scoped**: the flag is the same for every account, so sign-out leaves it alone.
 */
export const configureGamesStore = (deps: GamesStoreDeps): StoreApi<GamesStore> =>
  createStore<GamesStore>((set, get) => {
    let asking: Promise<void> | null = null;
    return {
      availability: GamesAvailability.Unknown,
      checkAvailability: () => {
        if (get().availability !== GamesAvailability.Unknown) return Promise.resolve();
        asking ??= deps.isEnabled().then((isOn) => {
          set({ availability: isOn ? GamesAvailability.On : GamesAvailability.Off });
        });
        return asking;
      },
      prepareLaunch: async (gameId, isSignedIn) => {
        const guest = await deps.guestId.execute();
        const session = isSignedIn ? await deps.openSession.execute(gameId) : null;
        return { token: session !== null && session.ok ? session.value.token : null, guestId: guest.ok ? guest.value : null };
      },
    };
  });
