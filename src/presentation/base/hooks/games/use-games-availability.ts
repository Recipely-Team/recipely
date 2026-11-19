import { useEffect } from 'react';
import { useStore } from 'zustand';
import { GamesAvailability, type GamesAvailabilityType } from '@application/games/games-availability';
import { useStores } from '@presentation/bootstrap/use-stores';

/**
 * Whether the Games hub is on (flag `games`, rule 23g) — asked once per launch through the games
 * store; `Unknown` until the answer lands. Entry points render nothing unless it is `On`.
 */
export const useGamesAvailability = (): GamesAvailabilityType => {
  const { gamesStore } = useStores();
  const availability = useStore(gamesStore, (s) => s.availability);
  const check = useStore(gamesStore, (s) => s.checkAvailability);
  useEffect(() => {
    if (availability === GamesAvailability.Unknown) void check();
  }, [availability, check]);
  return availability;
};
