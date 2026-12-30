import { type KeyValueStore, WebStorageStore } from '@shared-kernel/core';

/** localStorage throws in private mode and over quota: the kernel's store answers a failure, as the phone's does. */
export const kvStore: KeyValueStore = new WebStorageStore(() => localStorage);
