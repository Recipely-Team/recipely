import { useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { useStore } from 'zustand';
import { householdOf } from '@application/households/household-of';
import type { SharedThingType } from '@application/households/shared-thing';
import { AppStateStatusValue } from '@infrastructure/constants/app-state-status';
import { useIsScreenFocused } from '@presentation/base/hooks/assistant/use-is-screen-focused';
import { useIsSignedIn } from '@presentation/base/hooks/auth/use-is-signed-in';
import { useStores } from '@presentation/bootstrap/use-stores';

/** Quick enough to shop beside each other; one beat is one small request, and only a change costs more. */
const BEAT_MS = 5_000;

/**
 * Keeps a shared list or plan fresh while it is on screen.
 *
 * @remarks
 * - **Only what somebody looks at**: it stops when the screen is left, the app goes to the background
 *   or nobody shares it, and catches up at once on the way back.
 */
export const useFollowHousehold = (thing: SharedThingType): void => {
  const { householdStore } = useStores();
  const isFocused = useIsScreenFocused();
  const isSignedIn = useIsSignedIn();
  const isWatching = isFocused && isSignedIn;
  const isShared = useStore(householdStore, (s) => householdOf(s.state)?.isShared() ?? false);

  useEffect(() => {
    if (isWatching) void householdStore.getState().load();
  }, [householdStore, isWatching]);

  useEffect(() => {
    if (!isWatching || !isShared) return;
    const beat = (): void => {
      if (AppState.currentState === AppStateStatusValue.active) void householdStore.getState().follow(thing);
    };
    beat();
    const interval = setInterval(beat, BEAT_MS);
    const subscription = AppState.addEventListener('change', (next: AppStateStatus) => {
      if (next === AppStateStatusValue.active) beat();
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [householdStore, isShared, isWatching, thing]);
};
