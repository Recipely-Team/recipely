import { ALL_LOCALE_LIST, DEFAULT_LOCALE, SUPPORTED_LOCALE_LIST, isPreviewLocale, toSupportedLocale } from '@application/i18n/supported-locales';

describe('toSupportedLocale', () => {
  it.each([
    ['tr-TR', 'tr'],
    ['TR', 'tr'],
    ['  tr_TR ', DEFAULT_LOCALE],
    ['de-AT', 'de'],
  ])('maps %s to a supported language or the default', (input, expected) => {
    expect(toSupportedLocale(input)).toBe(expected);
  });

  it('falls back to the default for a language it has no catalogue for', () => {
    expect(toSupportedLocale('xx-YY')).toBe(DEFAULT_LOCALE);
  });

  it('falls back to the default for nothing at all', () => {
    expect(toSupportedLocale(null)).toBe(DEFAULT_LOCALE);
    expect(toSupportedLocale(undefined)).toBe(DEFAULT_LOCALE);
    expect(toSupportedLocale('')).toBe(DEFAULT_LOCALE);
  });
});

describe('isPreviewLocale', () => {
  it('is true for every language listed after the selectable ones, and for no selectable one', () => {
    const selectable = SUPPORTED_LOCALE_LIST;
    const previews = ALL_LOCALE_LIST.filter((l) => !selectable.includes(l));

    expect(previews.every(isPreviewLocale)).toBe(true);
    expect(selectable.some(isPreviewLocale)).toBe(false);
    expect(isPreviewLocale('klingon')).toBe(false);
  });
});
