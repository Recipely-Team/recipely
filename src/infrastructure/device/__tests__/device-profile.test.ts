/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockConstants: { platform: { ios?: { model?: string; buildNumber?: string }; android?: { versionCode: number } } | undefined; expoConfig: { version?: string } | null } = { platform: undefined, expoConfig: null };
let mockLocales: { languageTag: string }[] = [];
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    get platform() {
      return mockConstants.platform;
    },
    get expoConfig() {
      return mockConstants.expoConfig;
    },
  },
}));
jest.mock('expo-localization', () => ({ getLocales: () => mockLocales }));

import { Platform } from 'react-native';
import { readDeviceProfile } from '@infrastructure/device/device-profile';

const setPlatform = (os: 'ios' | 'android', version: string | number, constants: object): void => {
  Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });
  Object.defineProperty(Platform, 'Version', { configurable: true, get: () => version });
  Object.defineProperty(Platform, 'constants', { configurable: true, get: () => constants });
};

describe('readDeviceProfile', () => {
  beforeEach(() => {
    mockConstants.platform = undefined;
    mockConstants.expoConfig = { version: '1.18.0' };
    mockLocales = [{ languageTag: 'tr-TR' }];
  });

  it('reads an Android phone: brand and model from the platform constants, the build from versionCode', () => {
    setPlatform('android', 35, { Brand: 'google', Model: 'Pixel 9' });
    mockConstants.platform = { android: { versionCode: 412 } };
    expect(readDeviceProfile()).toEqual({
      platform: 'android', osVersion: '35', brand: 'google', model: 'Pixel 9', appVersion: '1.18.0', build: '412', locale: 'tr-TR',
    });
  });

  it('reads an iPhone: the model comes from the manifest, never from the device name that holds a person’s name', () => {
    setPlatform('ios', '19.2', { systemName: 'iOS', deviceName: 'Ali’s iPhone' });
    mockConstants.platform = { ios: { model: 'iPhone 17 Pro', buildNumber: '88' } };
    const profile = readDeviceProfile();
    expect([profile.brand, profile.model, profile.build, profile.osVersion]).toEqual(['iOS', 'iPhone 17 Pro', '88', '19.2']);
    expect(Object.values(profile)).not.toContain('Ali’s iPhone');
  });

  it('says "unknown" for every fact the platform does not publish, instead of inventing one', () => {
    setPlatform('ios', '19.0', {});
    mockConstants.expoConfig = null;
    mockLocales = [];
    expect(readDeviceProfile()).toMatchObject({ brand: 'unknown', model: 'unknown', appVersion: 'unknown', build: 'unknown', locale: 'unknown' });
  });

  it.each([
    ['an empty string', ''],
    ['a number', 7],
    ['null', null],
  ])('treats a Brand that is %s as missing and falls back to the next source', (_name, brand) => {
    setPlatform('android', 34, { Brand: brand, systemName: 'Android', Model: '' });
    mockConstants.platform = { android: { versionCode: 1 } };
    const profile = readDeviceProfile();
    expect([profile.brand, profile.model]).toEqual(['Android', 'unknown']);
  });

  it('survives an app config with no version', () => {
    setPlatform('android', 34, { Model: 'X' });
    mockConstants.expoConfig = {};
    expect(readDeviceProfile().appVersion).toBe('unknown');
  });
});
