import { useEffect } from 'react';
import { useLocale } from '@presentation/i18n';
import { useIsRightToLeft } from '@presentation/i18n/use-is-right-to-left';

/**
 * Tells the browser which language the page is in and which way it reads.
 *
 * @remarks
 * - **Dialogs open outside the app's root element**, straight under `<body>`, so the
 *   direction has to be on the document too or they would stay left-to-right.
 * - **`lang` picks the font**: the same Chinese and Japanese characters are drawn
 *   differently, and screen readers choose the voice from it.
 */
export const useDocumentLanguage = (): void => {
  const locale = useLocale();
  const isRightToLeft = useIsRightToLeft();
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = isRightToLeft ? 'rtl' : 'ltr';
  }, [locale, isRightToLeft]);
};
