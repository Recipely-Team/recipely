import { en } from '@presentation/i18n/locales/en';
import type { TranslationsType } from '@presentation/i18n/translations';

/**
 * The web ships only English up front and fetches the reader's language on demand.
 *
 * @remarks
 * - **Why.** All fourteen catalogues were ~1.3 MB of the web bundle, and a
 *   reader needs one; every feature added fourteen translations to everybody's
 *   download and kept pushing the bundle over its budget (CLAUDE.md §29).
 * - **English stays bundled**: it is the fallback for a missing key and what
 *   the static export renders, so the first paint never waits for a fetch.
 * - **Each `import()` is its own chunk**, fetched once and cached by the browser.
 */
export const bundledCatalogues: Readonly<Record<string, TranslationsType>> = { en };

const loaders: Readonly<Record<string, () => Promise<TranslationsType>>> = {
  tr: () => import('@presentation/i18n/locales/tr').then((m) => m.tr),
  es: () => import('@presentation/i18n/locales/es').then((m) => m.es),
  pt: () => import('@presentation/i18n/locales/pt').then((m) => m.pt),
  fr: () => import('@presentation/i18n/locales/fr').then((m) => m.fr),
  de: () => import('@presentation/i18n/locales/de').then((m) => m.de),
  it: () => import('@presentation/i18n/locales/it').then((m) => m.it),
  ru: () => import('@presentation/i18n/locales/ru').then((m) => m.ru),
  id: () => import('@presentation/i18n/locales/id').then((m) => m.id),
  ja: () => import('@presentation/i18n/locales/ja').then((m) => m.ja),
  ar: () => import('@presentation/i18n/locales/ar').then((m) => m.ar),
  zh: () => import('@presentation/i18n/locales/zh').then((m) => m.zh),
  ko: () => import('@presentation/i18n/locales/ko').then((m) => m.ko),
  hi: () => import('@presentation/i18n/locales/hi').then((m) => m.hi),
};

/** Fetches one catalogue; `undefined` for a language the app does not ship. */
export const loadCatalogue = (locale: string): Promise<TranslationsType | undefined> =>
  loaders[locale]?.() ?? Promise.resolve(undefined);
