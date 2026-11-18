import { createStore } from 'zustand/vanilla';
import type { StoreApi } from 'zustand/vanilla';
import { GamesAvailability } from '@application/games/games-availability';
import type { GamesStore } from '@application/games/games-store-contract';

interface GamesStoreDeps {
  /** The `games` flag (admin override, else build value). */
  isEnabled: () => Promise<boolean>;
}

/**
 * **Games hub** — only whether the hub is on. The games themselves are web packages on their own
 * origins; the hub lists them and the player screen hosts one in a WebView (Game Kit v1).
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
    };
  });
