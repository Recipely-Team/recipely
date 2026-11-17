import { useEffect } from 'react';
import { useStore } from 'zustand';
import type { ChefLook } from '@domain/chef/chef-look';
import { defaultChefLook } from '@domain/chef/default-chef-look';
import { useStores } from '@presentation/bootstrap/use-stores';
import { useIsSignedIn } from '@presentation/base/hooks/auth/use-is-signed-in';

/**
 * The chef the signed-in user dressed; the default chef for guests.
 *
 * @remarks
 * - **Asks once per session.** The first chef on screen loads the saved look;
 *   every later one reads the stored answer.
 */
export const useChefLook = (): ChefLook => {
  const { chefStore } = useStores();
  const isSignedIn = useIsSignedIn();
  const look = useStore(chefStore, (s) => s.look);
  const hasLoaded = useStore(chefStore, (s) => s.hasLoaded);

  useEffect(() => {
    if (isSignedIn && !hasLoaded) void chefStore.getState().refresh();
  }, [isSignedIn, hasLoaded, chefStore]);

  return isSignedIn ? look : defaultChefLook;
};
