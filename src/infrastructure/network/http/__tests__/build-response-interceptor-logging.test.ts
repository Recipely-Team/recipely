import type { AxiosResponse } from 'axios';
import { encryptEnvelope, keyFromHex } from '@infrastructure/crypto/aes-envelope';
import { buildResponseInterceptor } from '@infrastructure/network/http/build-response-interceptor';

const appKey = keyFromHex('a'.repeat(64));
const otherKey = keyFromHex('b'.repeat(64));
const options = {
  baseUrl: 'https://api.test',
  tokenProvider: () => Promise.resolve(null),
  localeProvider: () => Promise.resolve('en'),
};
const responseOf = (data: unknown, config: object = { url: '/x' }): AxiosResponse =>
  ({ status: 200, data, config }) as unknown as AxiosResponse;

describe('buildResponseInterceptor logging', () => {
  let log: jest.SpyInstance;
  beforeEach(() => {
    log = jest.spyOn(console, 'log').mockImplementation(() => undefined);
  });
  afterEach(() => log.mockRestore());

  it('stays silent when logging is off', () => {
    buildResponseInterceptor(options, appKey)(responseOf({ ok: 1 }));

    expect(log).not.toHaveBeenCalled();
  });

  it('logs the status and url when logging is on', () => {
    buildResponseInterceptor({ ...options, enableLogging: true }, appKey)(responseOf({ ok: 1 }));
    buildResponseInterceptor({ ...options, enableLogging: true }, appKey)(responseOf({ ok: 1 }, {}));

    expect(log).toHaveBeenCalledTimes(2);
  });

  it('logs a decrypt failure and still rejects the reply', () => {
    const intercept = buildResponseInterceptor({ ...options, enableLogging: true }, appKey);

    expect(() => intercept(responseOf(encryptEnvelope({ data: {} }, otherKey)))).toThrow();
    expect(log).toHaveBeenCalledTimes(1);
  });
});
