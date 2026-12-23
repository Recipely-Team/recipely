import { UnauthorizedFailure, UnknownFailure } from '@core/failure';
import { HttpMethod } from '@infrastructure/network/http/http-method';
import { AxiosHttpClient } from '@infrastructure/network/http/axios-http-client';
import type { AxiosHttpClientOptions } from '@infrastructure/network/http/axios-http-client-options';

const mockRequest = jest.fn();
const mockCreate = jest.fn();
const mockResponseUse = jest.fn();

jest.mock('@infrastructure/crypto/aes-envelope', () => ({
  __esModule: true,
  encryptEnvelope: jest.fn((body: unknown) => body),
  decryptEnvelope: jest.fn((body: unknown) => body),
  keyFromHex: jest.fn(() => new Uint8Array(32)),
  EnvelopeDecryptError: class extends Error {},
}));

jest.mock('axios', () => {
  const instance = {
    request: (config: unknown) => mockRequest(config),
    interceptors: {
      request: { use: jest.fn() },
      response: { use: (...args: unknown[]) => mockResponseUse(...args) },
    },
  };
  class FakeAxiosError extends Error {}
  const create = (config: unknown) => {
    mockCreate(config);
    return instance;
  };
  return { __esModule: true, create, default: { create }, AxiosError: FakeAxiosError, AxiosHeaders: class {} };
});

const clientWith = (over: Partial<AxiosHttpClientOptions> = {}): AxiosHttpClient =>
  new AxiosHttpClient({
    baseUrl: 'https://api.test',
    tokenProvider: () => Promise.resolve(null),
    localeProvider: () => Promise.resolve('en'),
    ...over,
  });

describe('AxiosHttpClient verbs', () => {
  beforeEach(() => {
    mockRequest.mockReset();
    mockCreate.mockReset();
    mockResponseUse.mockReset();
  });

  it.each([
    ['post', HttpMethod.Post],
    ['put', HttpMethod.Put],
    ['patch', HttpMethod.Patch],
  ] as const)('%s sends its body under the right verb and unwraps the data envelope', async (verb, method) => {
    mockRequest.mockResolvedValue({ status: 200, data: { data: { id: 'r1' } } });

    const result = await clientWith()[verb]('/recipes', { title: 'Mercimek çorbası' });

    expect(result).toEqual({ ok: true, value: { id: 'r1' } });
    expect(mockRequest).toHaveBeenCalledWith(expect.objectContaining({ method, url: '/recipes', data: { title: 'Mercimek çorbası' } }));
  });

  it('delete sends the delete verb with no body', async () => {
    mockRequest.mockResolvedValue({ status: 204, data: undefined });

    const result = await clientWith().delete('/recipes/1');

    expect(result.ok).toBe(true);
    expect(mockRequest).toHaveBeenCalledWith(expect.objectContaining({ method: HttpMethod.Delete, url: '/recipes/1' }));
  });

  it('returns a body without a data key as it came (health check)', async () => {
    mockRequest.mockResolvedValue({ status: 200, data: { status: 'up' } });

    const result = await clientWith().get('/health');

    expect(result).toEqual({ ok: true, value: { status: 'up' } });
  });

  it('turns a thrown transport error into a failure instead of throwing', async () => {
    mockRequest.mockRejectedValue(new Error('boom'));

    const result = await clientWith().post('/x', {});

    expect(result.ok).toBe(false);
    expect(!result.ok && result.failure).toBeInstanceOf(UnknownFailure);
  });

  it('survives a thrown null without crashing the breadcrumb', async () => {
    mockRequest.mockRejectedValue(null);
    const onRequestFailed = jest.fn();

    const result = await clientWith({ onRequestFailed }).get('/x');

    expect(result.ok).toBe(false);
    expect(onRequestFailed).toHaveBeenCalled();
  });

  it('honours the timeout and cookie-session options when building the transport', () => {
    clientWith({ timeoutMs: 1234, cookieSession: true });

    expect(mockCreate).toHaveBeenCalledWith(expect.objectContaining({ timeout: 1234, withCredentials: true, baseURL: 'https://api.test' }));
  });

  it('treats every status as an answer so the failure mapper, not axios, decides', () => {
    clientWith();
    const config = mockCreate.mock.calls[0]?.[0] as { validateStatus: (status: number) => boolean };

    expect(config.validateStatus(500)).toBe(true);
    expect(config.validateStatus(401)).toBe(true);
  });

  it('does not send cookies by default', () => {
    clientWith();

    expect(mockCreate).toHaveBeenCalledWith(expect.objectContaining({ withCredentials: false }));
  });

  it('rethrows a response-level transport error untouched so the caller maps it', async () => {
    clientWith();
    const onRejected = mockResponseUse.mock.calls[0]?.[1] as (error: unknown) => Promise<never>;
    const error = new Error('offline');

    await expect(onRejected(error)).rejects.toBe(error);
  });

  it('describes a failed request that has no method or url without crashing', async () => {
    mockRequest.mockResolvedValue({ status: 500, data: {} });
    const onRequestFailed = jest.fn();

    const result = await clientWith({ onRequestFailed }).request({});

    expect(result.ok).toBe(false);
    expect(onRequestFailed).toHaveBeenCalledWith(expect.stringContaining(' → '));
  });

  it('tries to renew the session for a 401 on a request without a url', async () => {
    mockRequest.mockResolvedValue({ status: 401, data: {} });
    const refreshSession = jest.fn(async () => ({ ok: false as const, failure: new UnauthorizedFailure('no') }));
    const onUnauthorized = jest.fn();

    await clientWith({ refreshSession, onUnauthorized }).request({});

    expect(refreshSession).toHaveBeenCalledTimes(1);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('refuses a request without a response config when it carries no request id', async () => {
    mockRequest.mockResolvedValue({ status: 401, data: {} });
    const onUnauthorized = jest.fn();

    const result = await clientWith({ onUnauthorized }).get('/me');

    expect(!result.ok && result.failure).toBeInstanceOf(UnauthorizedFailure);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });
});

describe('AxiosHttpClient.uploadMultipart', () => {
  class FakeXhr {
    status = 200;
    responseText = JSON.stringify({ data: { url: 'https://img' } });
    timeout = 0;
    upload = {};
    onload: (() => void) | null = null;
    open(): void {}
    setRequestHeader(): void {}
    send(): void {
      this.onload?.();
    }
  }
  const realXhr = global.XMLHttpRequest;
  beforeAll(() => {
    global.XMLHttpRequest = FakeXhr as unknown as typeof XMLHttpRequest;
  });
  afterAll(() => {
    global.XMLHttpRequest = realXhr;
  });

  it('answers the data of the upload', async () => {
    const result = await clientWith().uploadMultipart('/upload', new FormData());

    expect(result).toEqual({ ok: true, value: { url: 'https://img' } });
  });
});
