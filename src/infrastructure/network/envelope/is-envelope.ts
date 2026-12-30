import type { Envelope } from '@infrastructure/crypto/envelope';
import { isRecord, isString } from '@shared-kernel/core';

/** Narrows an arbitrary response body to an AES-GCM `Envelope`. */
export const isEnvelope = (body: unknown): body is Envelope =>
  isRecord(body) && isString(body['payload']) && isString(body['iv']);
