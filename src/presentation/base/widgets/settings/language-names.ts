import { LocaleConstants } from '@application/i18n/locale-constants';

/**
 * Each language written in ITSELF.
 *
 * @remarks
 * - **Never translated.** A picker that says "Spanish" in the app's current
 *   language is useless to the person who cannot read that language — which is
 *   exactly the person reaching for the picker. Every entry is the endonym, so
 *   the row a user wants is legible before they can read anything else.
 * - **Every language the app ships has one**, or this file does not compile: four
 *   rows once read "ar", "hi", "zh" and "ko".
 */
export const LANGUAGE_NAMES: Readonly<Record<string, string>> = {
  [LocaleConstants.en]: 'English',
  [LocaleConstants.tr]: 'Türkçe',
  es: 'Español',
  pt: 'Português',
  fr: 'Français',
  de: 'Deutsch',
  it: 'Italiano',
  ru: 'Русский',
  id: 'Bahasa Indonesia',
  ar: 'العربية',
  hi: 'हिन्दी',
  zh: '简体中文',
  ja: '日本語',
  ko: '한국어',
} satisfies Record<keyof typeof LocaleConstants, string>;
