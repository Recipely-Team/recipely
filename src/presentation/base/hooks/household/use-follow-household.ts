import { useEffect } from 'react';
import { useStore } from 'zustand';
import { householdOf } from '@application/households/household-of';
import type { SharedThingType } from '@application/households/shared-thing';
import { useIsScreenFocused } from '@presentation/base/hooks/assistant/use-is-screen-focused';
import { useIsSignedIn } from '@presentation/base/hooks/auth/use-is-signed-in';
import { startBeat } from '@presentation/base/hooks/household/start-beat';
import { useStores } from '@presentation/bootstrap/use-stores';

/**
 * Keeps a shared list or plan fresh while it is on screen.
 *
 * @remarks
 * - **Only what somebody looks at**: it stops when the screen is left, the app goes to the background
 *   or they are in no household, and catches up at once on the way back.
 */
export const useFollowHousehold = (thing: SharedThingType): void => {
  const { householdStore } = useStores();
  const isFocused = useIsScreenFocused();
  const isSignedIn = useIsSignedIn();
  const isWatching = isFocused && isSignedIn;
  const isInOne = useStore(householdStore, (s) => householdOf(s.state) !== null);

  useEffect(() => {
    if (isWatching) void householdStore.getState().load();
  }, [householdStore, isWatching]);

  useEffect(() => {
    if (!isWatching || !isInOne) return;
    return startBeat(() => {
      const { state, follow, load } = householdStore.getState();
      // Alone in it: an invite is out, and whoever takes it joins without telling this screen.
      void (householdOf(state)?.isShared() === true ? follow(thing) : load());
    });
  }, [householdStore, isInOne, isWatching, thing]);
};
