import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { configureAppVersionStore } from '@application/app-version/app-version-store';
import { CheckAppVersionUseCase } from '@application/app-version/check-app-version-use-case';
import { DismissUpdateUseCase } from '@application/app-version/dismiss-update-use-case';
import type { VersionVerdict } from '@domain/app-version/version-verdict';
import type { PreferenceStoreInterface } from '@domain/storage/preference-store-interface';

const verdict = (status: VersionVerdict['status']): VersionVerdict => ({ status, reason: null, latestVersion: '1.4.0', minimumVersion: '1.3.0', storeUrl: null });
const unreadablePreferences: PreferenceStoreInterface = {
  get: () => Promise.resolve(fail(new NetworkFailure('disk'))),
  set: () => Promise.resolve(ok(undefined)),
};

describe('CheckAppVersionUseCase: a snooze that cannot be read', () => {
  it('still offers the update when the snooze preference is unreadable', async () => {
    const check = new CheckAppVersionUseCase({ check: async () => ok(verdict('updateAvailable')) }, unreadablePreferences, () => 1);

    const result = await check.execute();

    expect(result.ok && result.value.status).toBe('updateAvailable');
  });
});

describe('app version store: dismissing', () => {
  it('does nothing when no optional update is on offer', async () => {
    const set = jest.fn(async () => ok(undefined));
    const preferences: PreferenceStoreInterface = { get: async () => ok(null), set };
    const store = configureAppVersionStore({
      checkAppVersion: new CheckAppVersionUseCase({ check: async () => ok(verdict('upToDate')) }, preferences),
      dismissUpdate: new DismissUpdateUseCase(preferences),
    });
    await store.getState().check();

    await store.getState().dismissUpdate();

    expect(set).not.toHaveBeenCalled();
    expect(store.getState().state.status).toBe('upToDate');
  });
});
