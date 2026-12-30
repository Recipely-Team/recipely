/**
 * Locale codes the app ships translations for.
 *
 * The supported-locale list and the app default are derived from these in
 * `supported-locales.ts` next door; this is the single place a new language's
 * code is introduced.
 *
 * Lives in `application/`, not `core/`: which languages this product ships is a
 * decision about THIS app, not a reusable building block — the same reason the
 * DI token list sits in `application/di/` (see `docs/architecture.md` §core).
 *
 * A code lands here in the SAME commit as its catalogue in `@presentation/i18n`,
 * never before: a locale listed without a catalogue is offered in the picker and
 * then silently renders English, which reads as a broken translation rather than
 * a missing one.
 */
export const LocaleConstants = {
  en: 'en',
  tr: 'tr',
  es: 'es',
  /** Written as Brazilian Portuguese — the larger market; `pt-BR` narrows to `pt`. */
  pt: 'pt',
  fr: 'fr',
  de: 'de',
  it: 'it',
  ru: 'ru',
  id: 'id',
  /** Written from the right: `is-right-to-left.ts` mirrors the layout for it. */
  ar: 'ar',
  hi: 'hi',
  /** Simplified Chinese; `zh-TW` narrows to it too. */
  zh: 'zh',
  ja: 'ja',
  ko: 'ko',
} as const;
