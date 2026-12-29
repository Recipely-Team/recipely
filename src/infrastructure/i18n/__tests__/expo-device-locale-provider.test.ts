/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
let mockLocales: { languageCode: string | null }[] = [];
jest.mock('expo-localization', () => ({ getLocales: () => mockLocales }));

import { ExpoDeviceLocaleProvider } from '@infrastructure/i18n/expo-device-locale-provider';

describe('ExpoDeviceLocaleProvider', () => {
  it('answers the language of the first preferred locale, raw', () => {
    mockLocales = [{ languageCode: 'tr' }, { languageCode: 'en' }];

    expect(new ExpoDeviceLocaleProvider().getDeviceLocale()).toBe('tr');
  });

  it.each([
    ['no preferred locale', []],
    ['a first locale that reports no language code', [{ languageCode: null }]],
  ])('answers an empty string for %s, leaving the fallback to the locale service', (_name, locales) => {
    mockLocales = locales;

    expect(new ExpoDeviceLocaleProvider().getDeviceLocale()).toBe('');
  });
});
