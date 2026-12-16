import { useEffect } from 'react';
import { StoreStatus } from '@application/store/store-status';
import type { ApplicationStores } from '@application/di/application-stores';
import { setPushRegistrationHandler } from '@application/notifications/ensure-push-registration';
import { registerPushToken, unregisterPushToken } from '@infrastructure/notifications/push-token-registrar';

/**
 * Ties this device's push token to whoever is signed in (Android FCM, web
 * Firebase JS; iOS pending).
 *
 * @remarks
 * - **Signing out voids the token.** It stayed with the old account, whose
 *   notifications kept arriving on a phone somebody else now held.
 * - **Each account registers once**, the second one in the same run included.
 * - **One at a time**, so a slow removal cannot void the next account's token.
 */
export const usePushRegistration = ({ authStore, registerDeviceToken }: Pick<ApplicationStores, 'authStore' | 'registerDeviceToken'>): void => {
  useEffect(() => {
    let registeredFor: string | null = null;
    let queue: Promise<void> = Promise.resolve();
    const signedInUserId = (): string | null => {
      const { state } = authStore.getState();
      return state.status === StoreStatus.Authenticated ? state.session.user.id : null;
    };
    const register = (): void => {
      registeredFor = signedInUserId();
      if (registeredFor === null) return;
      queue = queue.then(() => registerPushToken((token, platform) => registerDeviceToken.execute(token, platform)));
    };
    const follow = (): void => {
      if (authStore.getState().state.status === StoreStatus.Loading) return;
      const userId = signedInUserId();
      if (userId === registeredFor) return;
      if (userId !== null) return register();
      registeredFor = null;
      queue = queue.then(unregisterPushToken);
    };
    // Exposed so a screen that promises a notification can retry after permission is granted.
    setPushRegistrationHandler(register);
    follow();
    return authStore.subscribe(follow);
  }, [authStore, registerDeviceToken]);
};
