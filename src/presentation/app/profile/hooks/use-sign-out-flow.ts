import { useState } from 'react';
import { useStore } from 'zustand';
import { useRouter } from 'expo-router';
import { useStores } from '@presentation/bootstrap/use-stores';
import { enterApp } from '@presentation/navigation/enter-app';
import { showSuccessToast } from '@presentation/base/feedback/show-toast';
import { RoutePaths } from '@presentation/base/constants';
import { useTranslations } from '@presentation/i18n';
import { useAssistantConfirmation } from '@presentation/base/hooks/assistant/actions/use-assistant-confirmation';

interface SignOutFlow {
  isVisible: boolean;
  open: () => void;
  close: () => void;
  confirm: () => Promise<void>;
}

/**
 * Signing out from Profile: one confirmation, opened from wherever the page draws the button.
 *
 * @remarks
 * - **One owner.** The wide web page puts Sign out in the identity card while
 *   the phone keeps it in the Account section; both open this same sheet.
 * - **Guest-first.** After signing out the user lands on the feed, not a login wall.
 * - **Spoken answers count**: the open sheet also takes a yes or no from the assistant.
 */
export const useSignOutFlow = (): SignOutFlow => {
  const t = useTranslations();
  const router = useRouter();
  const { authStore } = useStores();
  const signOut = useStore(authStore, (s) => s.signOut);
  const [isVisible, setVisible] = useState(false);

  const confirm = async (): Promise<void> => {
    setVisible(false);
    await signOut();
    enterApp(router, RoutePaths.recipes);
    showSuccessToast(t.settings.signedOut);
  };

  useAssistantConfirmation(isVisible, () => void confirm(), () => setVisible(false));

  return { isVisible, open: () => setVisible(true), close: () => setVisible(false), confirm };
};
