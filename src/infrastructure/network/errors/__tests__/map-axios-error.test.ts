import { AxiosError, type AxiosResponse } from 'axios';
import { EnvelopeDecryptError } from '@infrastructure/crypto/envelope-decrypt-error';
import { mapAxiosError } from '@infrastructure/network/errors/map-axios-error';
import { FailureCodes } from '@shared-kernel/core';

/**
 * React Native passes only axios's code and "Network Error" up from the native
 * transport. The code was dropped, so "You're offline" on an online phone
 * reached us with nothing to tell a refused connection from a dead one.
 */
describe('mapAxiosError — a request that got no response', () => {
  it('keeps the transport code in the network failure', () => {
    const error = new AxiosError('Network Error', 'ERR_NETWORK', undefined, {});

    const failure = mapAxiosError(error);

    expect(failure.code).toBe(FailureCodes.network);
    expect(failure.message).toBe('ERR_NETWORK: Network Error');
  });
});

describe('mapAxiosError — every other way a request ends', () => {
  it('reports a bad envelope as a validation failure', () => {
    const failure = mapAxiosError(new EnvelopeDecryptError('wrong key'));

    expect(failure.code).toBe(FailureCodes.validation);
    expect(failure.message).toContain('wrong key');
  });

  it('reports a thing that is not an axios error as unknown', () => {
    expect(mapAxiosError('boom').code).toBe(FailureCodes.unexpected);
    expect(mapAxiosError(undefined).code).toBe(FailureCodes.unexpected);
  });

  it.each(['ECONNABORTED', 'ETIMEDOUT'])('reports %s as a timeout', (code) => {
    expect(mapAxiosError(new AxiosError('slow', code)).code).toBe(FailureCodes.timeout);
  });

  it('maps a response status through the server error body', () => {
    const response = { status: 404, data: { error: { code: 'not_found', message: 'gone' } } } as AxiosResponse;

    expect(mapAxiosError(new AxiosError('x', 'ERR_BAD_REQUEST', undefined, {}, response)).code).toBe(FailureCodes.notFound);
  });

  it('reports a request that failed before it was sent as unknown, keeping the cause', () => {
    const error = new AxiosError('bad config', 'ERR_BAD_OPTION');

    const failure = mapAxiosError(error);

    expect(failure.code).toBe(FailureCodes.unexpected);
    expect(failure.message).toBe('bad config');
  });
});
