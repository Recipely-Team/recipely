import { Linking, Platform } from 'react-native';
import { StoreLinks } from '@infrastructure/constants/store-links';
import { openStore } from '@presentation/base/utils/open-store';

describe('openStore', () => {
  const originalOs = Platform.OS;

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOs });
    jest.restoreAllMocks();
  });

  it('opens the listing the version check named', () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);

    openStore('https://example.test/listing');

    expect(open).toHaveBeenCalledWith('https://example.test/listing');
  });

  it('falls back to the App Store listing on iOS when none was named', () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios' });
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);

    openStore(null);

    expect(open).toHaveBeenCalledWith(StoreLinks.ios);
  });

  it('falls back to the Play Store listing elsewhere when none was named', () => {
    Object.defineProperty(Platform, 'OS', { value: 'android' });
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);

    openStore(null);

    expect(open).toHaveBeenCalledWith(StoreLinks.android);
  });

  it('does not throw when the device cannot open the link', async () => {
    jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no handler'));

    expect(() => openStore(null)).not.toThrow();
    await Promise.resolve();
  });
});
