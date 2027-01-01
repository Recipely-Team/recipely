import { Platform } from 'react-native';
import { isEmulator } from '@infrastructure/device/is-emulator';

/** 74 of the 79 Android reports in a week of Crashlytics came from our own test emulator (2027-01-01). */
describe('isEmulator', () => {
  const on = (constants: object): boolean => {
    Object.defineProperty(Platform, 'constants', { configurable: true, get: () => constants });
    return isEmulator();
  };

  it('knows our test emulator by its model or its build', () => {
    expect(on({ Model: 'sdk_gphone16k_arm64', Fingerprint: '' })).toBe(true);
    expect(on({ Model: 'Pixel', Fingerprint: 'google/sdk_gphone64_arm64/emu64a:16/user' })).toBe(true);
  });

  it('never takes a phone for one, not even a cheap one with a generic build', () => {
    expect(on({ Model: 'M2102J20SG', Fingerprint: 'POCO/vayu_global/vayu:13/release-keys' })).toBe(false);
    expect(on({ Model: 'X5', Fingerprint: 'generic/full_x5/x5:9/user/release-keys' })).toBe(false);
    expect(on({ systemName: 'iOS' })).toBe(false);
  });
});
