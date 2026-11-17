import { useContext, useEffect, useSyncExternalStore } from 'react';
import type { TranslationsType } from '@presentation/i18n/translations';
import { ensureCatalogue, subscribeCatalogues, translationsFor } from '@presentation/i18n/i18n';
import { useLocale } from '@presentation/i18n/use-locale';
import { LocalePreviewContext } from '@presentation/i18n/locale-preview-context';

/**
 * The catalogue in the language the user chose, re-read when they choose another.
 *
 * @remarks
 * - **The language is state, so it is read as state.** It subscribes through
 *   {@link useLocale}; the catalogue it returns is a different object for each
 *   language and the same object otherwise, so a switch re-renders exactly the
 *   components that show text, and the React Compiler's caches key on it.
 * - **A preview wins over the app language.** Inside a {@link LocalePreviewContext}
 *   the catalogue is the previewed one; outside it, nothing changes.
 * - **Pure helpers take the catalogue as a parameter** rather than reading it
 *   themselves: a helper that read the language on its own would be cached on
 *   its other arguments and keep the old language.
 * - **The web fetches catalogues on demand**, so the catalogue is read through
 *   `useSyncExternalStore`: when the language's file arrives, every component
 *   showing text re-renders with it. A previewed language is fetched here too.
 */
export const useTranslations = (): TranslationsType => {
  const appLocale = useLocale();
  const previewLocale = useContext(LocalePreviewContext);
  const locale = previewLocale ?? appLocale;
  useEffect(() => {
    void ensureCatalogue(locale);
  }, [locale]);
  const read = (): TranslationsType => translationsFor(locale);
  return useSyncExternalStore(subscribeCatalogues, read, read);
};
