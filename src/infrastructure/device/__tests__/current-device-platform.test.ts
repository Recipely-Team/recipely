import { Platform } from 'react-native';
import { DevicePlatform } from '@domain/notifications/device-platform';
import { currentDevicePlatform } from '@infrastructure/device/current-device-platform';

describe('currentDevicePlatform', () => {
  const original = Platform.OS;
  afterEach(() => {
    Platform.OS = original;
  });

  it.each([
    ['ios', DevicePlatform.Ios],
    ['android', DevicePlatform.Android],
    ['web', DevicePlatform.Web],
    ['windows', DevicePlatform.Web],
    ['macos', DevicePlatform.Web],
  ] as const)('names a %s runtime %s for the backend', (os, expected) => {
    Platform.OS = os;
    expect(currentDevicePlatform()).toBe(expected);
  });
});
