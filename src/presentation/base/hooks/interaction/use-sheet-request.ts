import { useState } from 'react';
import type { Failure } from '@shared-kernel/core';
import { failureContent } from '@presentation/base/errors/failure-lookups';
import { showSuccessToast } from '@presentation/base/feedback/show-toast';
import { useTranslations } from '@presentation/i18n';

interface SheetRequest {
  isBusy: boolean;
  /** Why the last try failed, for the sheet that is still open. */
  error: string | undefined;
  clearError: () => void;
  run: (request: () => Promise<Failure | null>, doneMessage: string) => Promise<void>;
}

/**
 * A request sent from an open sheet: the sheet stays with the reason when it
 * fails. `onDone` closes it first, because a toast is drawn under a modal.
 */
export const useSheetRequest = (onDone: () => void): SheetRequest => {
  const t = useTranslations();
  const [isBusy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  const run: SheetRequest['run'] = async (request, doneMessage) => {
    if (isBusy) return;
    setBusy(true);
    setError(undefined);
    const failure = await request();
    setBusy(false);
    if (failure !== null) {
      setError(failureContent(t, failure).body);
      return;
    }
    onDone();
    showSuccessToast(doneMessage);
  };

  return { isBusy, error, clearError: () => setError(undefined), run };
};
