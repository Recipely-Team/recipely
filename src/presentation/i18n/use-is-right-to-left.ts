import { isRightToLeft } from '@application/i18n/is-right-to-left';
import { useLocale } from '@presentation/i18n/use-locale';

/** Whether the app's language reads from the right (Arabic), re-read when the language changes. */
export const useIsRightToLeft = (): boolean => isRightToLeft(useLocale());
