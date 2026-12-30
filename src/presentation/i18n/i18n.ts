import { en } from '@presentation/i18n/locales/en';
import type { TranslationsType } from '@presentation/i18n/translations';
import { getLocaleService } from '@application/i18n/get-locale-service';
import { bundledCatalogues, loadCatalogue } from '@presentation/i18n/locale-catalogues';

/**
 * The catalogues on hand: every one on a phone, English on the web until the
 * reader's language arrives (`locale-catalogues.web.ts`).
 */
const catalogues = new Map<string, TranslationsType>(Object.entries(bundledCatalogues));
const pending = new Map<string, Promise<void>>();
const catalogueListeners = new Set<() => void>();

/**
 * Makes sure `locale`'s catalogue is on hand, fetching it once if not.
 *
 * @remarks
 * - **Resolves either way**: a failed fetch leaves English showing, never a crash.
 * - **Listeners hear about an arrival**, so text on screen re-renders in the new language.
 */
export const ensureCatalogue = (locale: string): Promise<void> => {
  if (catalogues.has(locale)) return Promise.resolve();
  const inFlight = pending.get(locale);
  if (inFlight !== undefined) return inFlight;
  const load = loadCatalogue(locale)
    .then((catalogue) => {
      if (catalogue === undefined) return;
      catalogues.set(locale, catalogue);
      catalogueListeners.forEach((listener) => listener());
    })
    .catch(() => undefined)
    .then(() => {
      pending.delete(locale);
    });
  pending.set(locale, load);
  return load;
};

/** Subscribes to catalogue arrivals (for `useSyncExternalStore`). */
export const subscribeCatalogues = (listener: () => void): (() => void) => {
  catalogueListeners.add(listener);
  return () => {
    catalogueListeners.delete(listener);
  };
};

/**
 * The catalogue for the language right now, read outside rendering.
 *
 * @remarks
 * - **Not for rendering.** A component or hook reads `useTranslations()`: the
 *   language is state, and a value read from a global during render is one the
 *   React Compiler caches past a language switch. This is for code that runs
 *   later — a toast raised from a handler, a notification scheduled for an alarm.
 *
 * Presentation-side view of the app's language. The state itself lives in the
 * application-layer `LocaleService` — the single source of truth it shares with
 * the `Accept-Language` header — so what the user reads and what the backend is
 * asked for can never drift apart.
 */
export const t = (): TranslationsType => translationsFor(getLocaleService().getLocale());

/** The catalogue for `locale`, English for one the app does not ship. */
export const translationsFor = (locale: string): TranslationsType => catalogues.get(locale) ?? en;

/**
 * Restores the persisted language choice. Awaited during bootstrap before the
 * first request goes out, so a saved preference always beats the device
 * language seed.
 */
export const hydrateLocale = (): Promise<void> => {
  void ensureCatalogue(getLocaleService().getLocale());
  return getLocaleService()
    .hydrate()
    .then(() => ensureCatalogue(getLocaleService().getLocale()));
};

/** Two quick picks: the slower download must not win over the later choice. */
let lastChosen: string | null = null;

/**
 * Switches the active locale and persists the choice across app restarts.
 * On the web the new catalogue is fetched first, so the screen changes language
 * once, straight from the old one, instead of flashing English in between.
 */
export const setLocale = (lang: string): void => {
  lastChosen = lang;
  if (catalogues.has(lang)) {
    getLocaleService().setLocale(lang);
    return;
  }
  void ensureCatalogue(lang).then(() => {
    if (lastChosen === lang) getLocaleService().setLocale(lang);
  });
};

export const getLocale = (): string => getLocaleService().getLocale();

/** Subscribes to locale changes (for `useSyncExternalStore`). */
export const subscribeLocale = (listener: () => void): (() => void) =>
  getLocaleService().subscribe(listener);

/** Current locale snapshot (for `useSyncExternalStore`). */
export const getLocaleSnapshot = (): string => getLocaleService().getLocale();
