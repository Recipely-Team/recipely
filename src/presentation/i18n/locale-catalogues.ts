import { ar } from '@presentation/i18n/locales/ar';
import { de } from '@presentation/i18n/locales/de';
import { en } from '@presentation/i18n/locales/en';
import { es } from '@presentation/i18n/locales/es';
import { fr } from '@presentation/i18n/locales/fr';
import { hi } from '@presentation/i18n/locales/hi';
import { id } from '@presentation/i18n/locales/id';
import { it } from '@presentation/i18n/locales/it';
import { ja } from '@presentation/i18n/locales/ja';
import { ko } from '@presentation/i18n/locales/ko';
import { pt } from '@presentation/i18n/locales/pt';
import { ru } from '@presentation/i18n/locales/ru';
import { tr } from '@presentation/i18n/locales/tr';
import { zh } from '@presentation/i18n/locales/zh';
import type { TranslationsType } from '@presentation/i18n/translations';

/**
 * Phones carry every catalogue in the app bundle: there is no download to save,
 * and a language switch is instant. (The web loads them on demand —
 * `locale-catalogues.web.ts`.)
 *
 * `ar` is present and complete but deliberately NOT in `LocaleConstants`: the
 * app has no RTL layout yet, and Arabic laid out left-to-right is harder to
 * read than English. The translation waits here for the day the layout lands.
 */
export const bundledCatalogues: Readonly<Record<string, TranslationsType>> = {
  en, tr, es, pt, fr, de, it, ru, id, ja, ar, zh, ko, hi,
};

/** Nothing to fetch on a phone: every catalogue is already bundled. */
export const loadCatalogue = (_locale: string): Promise<TranslationsType | undefined> => Promise.resolve(undefined);
