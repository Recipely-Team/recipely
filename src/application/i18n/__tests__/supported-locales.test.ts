import { isRightToLeft } from '@application/i18n/is-right-to-left';
import { DEFAULT_LOCALE, SUPPORTED_LOCALE_LIST, toSupportedLocale } from '@application/i18n/supported-locales';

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

describe('the languages the app offers', () => {
  // The picker listed Arabic, Hindi, Chinese, Japanese and Korean as "coming soon" (owner, 2026-12-30).
  it('offers all fourteen, and a phone set to one opens in it', () => {
    expect(SUPPORTED_LOCALE_LIST).toHaveLength(14);
    expect(['ar-EG', 'hi-IN', 'zh-Hans-CN', 'ja-JP', 'ko-KR'].map(toSupportedLocale)).toEqual(['ar', 'hi', 'zh', 'ja', 'ko']);
  });

  it('mirrors the layout for Arabic alone', () => {
    expect(SUPPORTED_LOCALE_LIST.filter(isRightToLeft)).toEqual(['ar']);
  });
});
