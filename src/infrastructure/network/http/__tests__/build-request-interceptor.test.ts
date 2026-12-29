import { AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { keyFromHex } from '@infrastructure/crypto/aes-envelope';
import { buildRequestInterceptor } from '@infrastructure/network/http/build-request-interceptor';
import type { AxiosHttpClientOptions } from '@infrastructure/network/http/axios-http-client-options';
import { MULTIPART_UPLOAD_TIMEOUT_MS } from '@infrastructure/constants/api/api-timeouts';

const aesKey = keyFromHex('a'.repeat(64));
const baseOptions: AxiosHttpClientOptions = {
  baseUrl: 'https://api.test',
  tokenProvider: () => Promise.resolve('tok'),
  localeProvider: () => Promise.resolve('tr'),
};

const configOf = (over: Partial<InternalAxiosRequestConfig>): InternalAxiosRequestConfig =>
  ({ headers: new AxiosHeaders(), ...over }) as InternalAxiosRequestConfig;

describe('buildRequestInterceptor', () => {
  it('attaches the bearer token and the language to every request', async () => {
    const config = await buildRequestInterceptor(baseOptions, aesKey)(configOf({ method: 'get', url: '/me' }));

    expect(config.headers.get('Authorization')).toBe('Bearer tok');
    expect(config.headers.get('Accept-Language')).toBe('tr');
  });

  it('seals a POST body into an envelope the backend can open', async () => {
    const config = await buildRequestInterceptor(baseOptions, aesKey)(
      configOf({ method: 'post', url: '/recipes', data: { name: 'Mercimek çorbası' } }),
    );

    expect(config.data).toEqual(expect.objectContaining({ payload: expect.any(String), iv: expect.any(String) }));
    expect(config.headers['Content-Type']).toBe('application/json');
  });

  it('seals an empty envelope for a bodied method with no data', async () => {
    const post = await buildRequestInterceptor(baseOptions, aesKey)(configOf({ method: 'post', url: '/x' }));

    expect(post.data).toEqual(expect.objectContaining({ payload: expect.any(String), iv: expect.any(String) }));
  });

  it('leaves a GET without a body', async () => {
    const config = await buildRequestInterceptor(baseOptions, aesKey)(configOf({ method: 'get', url: '/recipes' }));

    expect(config.data).toBeUndefined();
  });

  it('sends multipart FormData untouched with the longer upload budget and no JSON content type', async () => {
    const form = new FormData();
    const headers = new AxiosHeaders();
    headers.set('Content-Type', 'application/json');

    const config = await buildRequestInterceptor(baseOptions, aesKey)(configOf({ method: 'post', url: '/upload', data: form, headers }));

    expect(config.data).toBe(form);
    expect(config.headers.get('Content-Type')).toBeUndefined();
    expect(config.timeout).toBe(MULTIPART_UPLOAD_TIMEOUT_MS);
    expect(config.transformRequest).toHaveLength(1);
    const transform = (config.transformRequest as ((d: unknown) => unknown)[])[0];
    expect(transform?.(form)).toBe(form);
  });

  it('sends FormData untouched even when the headers are a plain object', async () => {
    const form = new FormData();

    const config = await buildRequestInterceptor(baseOptions, aesKey)(
      configOf({ method: 'post', url: '/upload', data: form, headers: { set: jest.fn() } as unknown as AxiosHeaders }),
    );

    expect(config.data).toBe(form);
  });

  it('works when the request has no method or url yet', async () => {
    const config = await buildRequestInterceptor(baseOptions, aesKey)(configOf({}));

    expect(config.headers.get('Authorization')).toBe('Bearer tok');
  });

  it('logs the request line only when logging is on', async () => {
    const log = jest.spyOn(console, 'log').mockImplementation(() => undefined);
    await buildRequestInterceptor(baseOptions, aesKey)(configOf({ method: 'get', url: '/me' }));
    expect(log).not.toHaveBeenCalled();

    await buildRequestInterceptor({ ...baseOptions, enableLogging: true }, aesKey)(configOf({ method: 'get', url: '/me', baseURL: 'https://api.test' }));
    await buildRequestInterceptor({ ...baseOptions, enableLogging: true }, aesKey)(configOf({}));
    expect(log).toHaveBeenCalledTimes(2);
    log.mockRestore();
  });
});
