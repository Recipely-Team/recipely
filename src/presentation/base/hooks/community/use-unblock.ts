import { useState } from 'react';
import { useStores } from '@presentation/bootstrap/use-stores';
import { showErrorToast, showSuccessToast } from '@presentation/base/feedback/show-toast';
import { withName } from '@presentation/base/utils/with-name';
import { useTranslations } from '@presentation/i18n';

interface Unblock {
  /** Who is being unblocked; one at a time. */
  pendingId: string | null;
  unblock: (userId: string, name: string) => void;
}

/** Unblocks someone and says how it went. */
export const useUnblock = (): Unblock => {
  const t = useTranslations();
  const { blocksStore } = useStores();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const send = async (userId: string, name: string): Promise<void> => {
    setPendingId(userId);
    const failure = await blocksStore.getState().unblock(userId);
    setPendingId(null);
    if (failure === null) showSuccessToast(withName(t.blocks.unblocked, name));
    else showErrorToast(failure);
  };

  return {
    pendingId,
    unblock: (userId, name) => {
      if (pendingId === null) void send(userId, name);
    },
  };
};
