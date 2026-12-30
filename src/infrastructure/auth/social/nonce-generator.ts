import * as Crypto from 'expo-crypto';
import { digestStringAsync, CryptoDigestAlgorithm } from 'expo-crypto';
import { Chars, Radix } from '@shared-kernel/core';

/** Pad character for a single-digit hex byte. */
const HEX_PAD = Chars.zeroDigit;

/** Generates a cryptographically random hex nonce of the given byte length. */
/** 32 bytes of entropy — what Apple's Sign In documentation asks for. */
const NONCE_BYTE_LENGTH = 32;

export const generateNonce = (byteLength = NONCE_BYTE_LENGTH): string => {
  const bytes = Crypto.getRandomBytes(byteLength);
  return Array.from(bytes)
    .map((b) => b.toString(Radix.hex).padStart(Radix.hexCharsPerByte, HEX_PAD))
    .join(Chars.empty);
};

/** SHA-256 hashes a raw string nonce and returns the hex digest. */
export const hashNonce = (raw: string): Promise<string> =>
  digestStringAsync(CryptoDigestAlgorithm.SHA256, raw);
