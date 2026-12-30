import { LocaleConstants } from '@application/i18n/locale-constants';
import { useLocale } from '@presentation/i18n/use-locale';

/** Languages whose letters connect within a word. */
const JOINED: readonly string[] = [LocaleConstants.ar, LocaleConstants.hi];

/** Whether the app's language joins its letters (Arabic, Hindi), where letter spacing breaks a word apart. */
export const useIsJoinedScript = (): boolean => JOINED.includes(useLocale());
