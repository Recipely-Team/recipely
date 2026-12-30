import type { Failure, Result } from '@shared-kernel/core';
import type { DevicePlatform } from '@domain/notifications/device-platform';

/** Registers a push token with the backend; shared contract of the platform pair. */
export type RegisterTokenFn = (
  token: string,
  platform: DevicePlatform,
) => Promise<Result<void, Failure>>;
