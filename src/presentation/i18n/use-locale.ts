import { useSyncExternalStore } from 'react';
import { DEFAULT_LOCALE } from '@application/i18n/supported-locales';
import { subscribeLocale, getLocaleSnapshot } from '@presentation/i18n/i18n';

/** The language the static export is rendered in. */
const prerenderLocale = (): string => DEFAULT_LOCALE;

/**
 * Subscribes the calling component to locale changes so its `t()` strings (and
 * any locale-dependent data effects) refresh when the user switches language.
 * Returns the active locale code.
 *
 * @remarks
 * - **The web pages are built in English**, so the browser's first pass says English too and React
 *   switches straight after. Saying Arabic at once made React keep the built page's left-to-right
 *   layout: it does not correct attributes that differ (docs/regressions.md). Phones never hydrate.
 */
export const useLocale = (): string => useSyncExternalStore(subscribeLocale, getLocaleSnapshot, prerenderLocale);
