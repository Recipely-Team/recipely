import { container } from '@core/di/container';
import { TOKENS } from '@application/di/tokens';
import { LocaleService } from '@application/i18n/locale-service';
import { getLocaleService } from '@application/i18n/get-locale-service';
import { noopPreferenceStore } from '@application/storage/noop-preference-store';
import { DEFAULT_LOCALE } from '@application/i18n/supported-locales';

describe('getLocaleService', () => {
  afterEach(() => {
    container.reset();
  });

  it('answers a detached service at the default locale when no composition root ran', () => {
    expect(getLocaleService().getLocale()).toBe(DEFAULT_LOCALE);
  });

  it('answers the same detached service every time', () => {
    expect(getLocaleService()).toBe(getLocaleService());
  });

  it('answers the registered service once the composition root ran', () => {
    const registered = new LocaleService(noopPreferenceStore, { getDeviceLocale: () => DEFAULT_LOCALE });
    container.register(TOKENS.LocaleService, () => registered);

    expect(getLocaleService()).toBe(registered);
  });
});
