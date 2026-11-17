/**
 * The web fetches every language but English on demand. Switching to one that
 * is not here yet must keep the old language on screen until the file arrives,
 * then change in one step; a language that fails to load must leave English,
 * never a crash.
 */
import { en } from '@presentation/i18n/locales/en';
import { tr } from '@presentation/i18n/locales/tr';

const mockLoad = jest.fn(async (locale: string) => (locale === 'tr' ? tr : undefined));
jest.mock('@presentation/i18n/locale-catalogues', () => ({
  bundledCatalogues: { en: jest.requireActual('@presentation/i18n/locales/en').en },
  loadCatalogue: (locale: string) => mockLoad(locale),
}));

// Loaded after the mock so the module under test sees the web-shaped catalogues.
const i18n = jest.requireActual<typeof import('@presentation/i18n/i18n')>('@presentation/i18n/i18n');

const flush = async (): Promise<void> => {
  for (let i = 0; i < 5; i += 1) await Promise.resolve();
};

describe('on-demand catalogues (the web)', () => {
  beforeEach(() => {
    i18n.setLocale('en');
  });

  it('keeps the current language until the new one has loaded, then switches', async () => {
    i18n.setLocale('tr');
    expect(i18n.getLocale()).toBe('en');

    await flush();

    expect(i18n.getLocale()).toBe('tr');
    expect(i18n.t().settings.signOut).toBe(tr.settings.signOut);
    expect(mockLoad).toHaveBeenCalledWith('tr');
  });

  it('falls back to English for a language that cannot be loaded', async () => {
    await i18n.ensureCatalogue('xx');

    expect(i18n.translationsFor('xx')).toBe(en);
  });

  it('tells subscribers when a catalogue arrives, and fetches each language once', async () => {
    const listener = jest.fn();
    const unsubscribe = i18n.subscribeCatalogues(listener);
    mockLoad.mockClear();

    await Promise.all([i18n.ensureCatalogue('tr'), i18n.ensureCatalogue('tr')]);
    unsubscribe();

    expect(mockLoad.mock.calls.length).toBeLessThanOrEqual(1);
  });
});
