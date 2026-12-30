import { LocaleConstants } from '@application/i18n/locale-constants';

/** Languages the app ships that are written from the right. */
const RIGHT_TO_LEFT: readonly string[] = [LocaleConstants.ar];

/** Whether `locale` is written from the right, so rows, paddings and arrows mirror. */
export const isRightToLeft = (locale: string): boolean => RIGHT_TO_LEFT.includes(locale);
