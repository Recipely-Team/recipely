import { useState } from 'react';
import { useStores } from '@presentation/bootstrap/use-stores';
import { useUnblock } from '@presentation/base/hooks/community/use-unblock';
import type { UseGuestGateResult } from '@presentation/base/hooks/auth/use-guest-gate-result';
import { useSheetRequest } from '@presentation/base/hooks/interaction/use-sheet-request';
import { withName } from '@presentation/base/utils/with-name';
import type { UserProfileEntity } from '@domain/user-profile/user-profile-entity';
import { useTranslations } from '@presentation/i18n';

/** Blocking the creator on screen (asked first, members only) and taking it back. */
export const useCreatorBlock = (profile: UserProfileEntity | null, requestGate: UseGuestGateResult['requestGate']) => {
  const t = useTranslations();
  const { blocksStore } = useStores();
  const { pendingId, unblock } = useUnblock();
  const [isAsking, setAsking] = useState(false);
  const { isBusy, error, clearError, run } = useSheetRequest(() => setAsking(false));

  return {
    isAsking,
    isBusy,
    error,
    isUnblocking: pendingId !== null,
    ask: (): void =>
      requestGate(() => {
        clearError();
        setAsking(true);
      }, t.blocks.signInToBlock),
    close: (): void => {
      if (!isBusy) setAsking(false);
    },
    confirm: (): void => {
      if (profile !== null) void run(() => blocksStore.getState().block(profile.id), withName(t.blocks.blocked, profile.displayName));
    },
    unblock: (): void => {
      if (profile !== null) unblock(profile.id, profile.displayName);
    },
  };
};
