import * as SecureStorage from 'expo-secure-store';
import { type SecureStore, SystemSecureStore } from '@shared-kernel/core';

/**
 * The key-value store for secrets only — the session, the device id, the attestation key —
 * on Expo SecureStore (Keychain / Keystore). Everything else goes to `kvStore` (MMKV):
 * SecureStore is documented for small secrets, and every access is a Keychain call.
 */
export const secureKvStore: SecureStore = new SystemSecureStore(SecureStorage);
