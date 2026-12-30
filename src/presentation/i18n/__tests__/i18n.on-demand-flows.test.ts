 
import { en } from '@presentation/i18n/locales/en';
import type { TranslationsType } from '@presentation/i18n/translations';

const mockPending: { resolve: (value: TranslationsType | undefined) => void; reject: (error: Error) => void } = {
  resolve: () => undefined,
  reject: () => undefined,
};
const mockLoad = jest.fn(
  (_locale: string) =>
    new Promise<TranslationsType | undefined>((resolve, reject) => {
      mockPending.resolve = resolve;
      mockPending.reject = reject;
    }),
);
jest.mock('@presentation/i18n/locale-catalogues', () => ({
  bundledCatalogues: { en: jest.requireActual('@presentation/i18n/locales/en').en },
  loadCatalogue: (locale: string) => mockLoad(locale),
}));

const i18n = jest.requireActual<typeof import('@presentation/i18n/i18n')>('@presentation/i18n/i18n');

describe('on-demand catalogues while a fetch is running', () => {
  beforeEach(() => {
    mockLoad.mockClear();
    i18n.setLocale('en');
  });

  it('shares one fetch between callers asking for the same language, and tells listeners once', async () => {
    const listener = jest.fn();
    const unsubscribe = i18n.subscribeCatalogues(listener);

    const first = i18n.ensureCatalogue('ko');
    const second = i18n.ensureCatalogue('ko');
    expect(second).toBe(first);
    mockPending.resolve({ ...en });
    await first;
    unsubscribe();

    expect(mockLoad).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('leaves English showing, and lets the next try fetch again, when the fetch fails', async () => {
    const loading = i18n.ensureCatalogue('hi');
    mockPending.reject(new Error('network down'));
    await expect(loading).resolves.toBeUndefined();
    expect(i18n.translationsFor('hi')).toBe(en);

    const retry = i18n.ensureCatalogue('hi');
    mockPending.resolve(undefined);
    await retry;

    expect(mockLoad).toHaveBeenCalledTimes(2);
  });

  it('does not tell listeners about a language the app does not ship', async () => {
    const listener = jest.fn();
    const unsubscribe = i18n.subscribeCatalogues(listener);

    const loading = i18n.ensureCatalogue('zz');
    mockPending.resolve(undefined);
    await loading;
    unsubscribe();

    expect(listener).not.toHaveBeenCalled();
  });

  it('restores the saved language and has its catalogue on hand when it is done', async () => {
    await i18n.hydrateLocale();

    expect(i18n.translationsFor(i18n.getLocale())).toBeDefined();
    expect(i18n.t()).toBe(i18n.translationsFor(i18n.getLocale()));
  });

  // Two quick picks: the first language, slower to download, replaced the second.
  it('keeps the language chosen last when an earlier one finishes downloading after it', async () => {
    const answers = new Map<string, (value: TranslationsType) => void>();
    mockLoad.mockImplementation((locale) => new Promise((resolve) => answers.set(locale, resolve)));
    i18n.setLocale('fr');
    i18n.setLocale('it');
    answers.get('it')?.({ ...en });
    await i18n.ensureCatalogue('it');
    answers.get('fr')?.({ ...en });
    await i18n.ensureCatalogue('fr');
    await Promise.resolve();
    expect(i18n.getLocale()).toBe('it');
  });
});
