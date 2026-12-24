import { bundledCatalogues, loadCatalogue } from '@presentation/i18n/locale-catalogues.web';
import { en } from '@presentation/i18n/locales/en';

describe('web locale catalogues', () => {
  it('ships English in the bundle, so the first paint needs no download', () => {
    expect(bundledCatalogues['en']).toBe(en);
  });

  it('has nothing to load for a language it does not ship', async () => {
    await expect(loadCatalogue('zz')).resolves.toBeUndefined();
  });
});
