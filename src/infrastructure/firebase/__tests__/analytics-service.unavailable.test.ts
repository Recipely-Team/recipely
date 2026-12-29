/**
 * A build without the Firebase native layer (Expo Go): requiring the analytics module throws
 * at load. The service must still load, and every call must be a quiet no-op.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@react-native-firebase/analytics', () => {
  throw new Error('RNFBAppModule not found');
});

import { analyticsService } from '@infrastructure/firebase/analytics-service';

describe('analyticsService without the native module', () => {
  it('loads, and enabling, logging an event and logging a screen all resolve without throwing', async () => {
    await expect(analyticsService.setEnabled(true)).resolves.toBeUndefined();
    await expect(analyticsService.logEvent('app_open', { a: 1 })).resolves.toBeUndefined();
    await expect(analyticsService.logScreen('RecipeListScreen')).resolves.toBeUndefined();
  });
});
