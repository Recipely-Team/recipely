import { Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { CharConstants } from '@core/constants';
import { formatInviteCode } from '@domain/households/format-invite-code';
import { householdInviteWebUrl } from '@infrastructure/constants/api/api-hosts';
import { showSuccessToast } from '@presentation/base/feedback/show-toast';
import { HouseholdCopyToken } from '@presentation/base/utils/household/household-copy-token';
import { useTranslations } from '@presentation/i18n';

/** Shares an invite through the system sheet; a browser without one gets it on the clipboard and a "Copied" toast. */
export const useShareHouseholdInvite = (): ((code: string) => void) => {
  const t = useTranslations();
  return (code: string): void => {
    const message = [t.household.shareMessage.replace(HouseholdCopyToken.code, formatInviteCode(code)), householdInviteWebUrl(code)].join(CharConstants.newline);
    // The link is in the message, so no `url`: Android would drop it and iOS would show it twice.
    void Share.share({ message, title: t.household.title }).catch(async () => {
      try {
        await Clipboard.setStringAsync(message);
        showSuccessToast(t.recipes.shareCopied);
      } catch {
        // Neither a share sheet nor a clipboard: the code is still on the page.
      }
    });
  };
};
