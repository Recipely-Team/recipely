import { useEffect, useEffectEvent } from 'react';

/**
 * Gives up on a game that never says it is ready.
 *
 * @remarks
 * - **Why.** A frame the browser blocks (a Content-Security-Policy refusal) fires no error, and
 *   a game that fails to boot sends nothing; without a deadline the player spun on
 *   "Loading the game…" forever, with nothing to tap but close.
 * - Restarts with every attempt (`attempt` is the player's reload key).
 */
export const useGameLoadTimeout = (isWaiting: boolean, attempt: number, timeoutMs: number, onTimeout: () => void): void => {
  const fire = useEffectEvent(onTimeout);
  useEffect(() => {
    if (!isWaiting) return undefined;
    const id = setTimeout(() => fire(), timeoutMs);
    return () => clearTimeout(id);
  }, [isWaiting, attempt, timeoutMs]);
};
