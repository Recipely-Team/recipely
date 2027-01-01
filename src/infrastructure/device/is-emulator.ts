import { Platform } from 'react-native';
import { hasKey, isString } from '@shared-kernel/core';

/** What Google's own Android emulators call themselves; no phone on sale does. */
const EMULATOR = /sdk_g(?:phone|oogle)|google_sdk|goldfish|ranchu|android sdk built for/i;

/**
 * Whether the app runs on an Android emulator rather than a phone.
 *
 * @remarks
 * - **Names, never guesses**: a plain "generic" build is not enough, cheap phones ship one. A wrong yes would
 *   silence the crash reports of a real person.
 * - **The iOS simulator answers no**: React Native publishes nothing that tells it apart.
 */
export const isEmulator = (): boolean => {
  const constants: unknown = Platform.constants;
  return ['Fingerprint', 'Model'].some((key) => hasKey(constants, key) && isString(constants[key]) && EMULATOR.test(constants[key]));
};
