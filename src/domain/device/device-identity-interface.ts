import type { Failure, Result } from '@shared-kernel/core';
import type { DeviceIdentity } from '@domain/device/device-identity';

/**
 * Port for the current install's identity. The implementation mints the id on
 * first use and persists it, so every later call answers the same id.
 */
export interface DeviceIdentityInterface {
  current(): Promise<Result<DeviceIdentity, Failure>>;
}
