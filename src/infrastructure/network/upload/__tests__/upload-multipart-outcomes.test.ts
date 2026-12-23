import { encryptEnvelope, keyFromHex } from '@infrastructure/crypto/aes-envelope';
import { uploadMultipart } from '@infrastructure/network/upload/upload-multipart';
import { NetworkFailure, TimeoutFailure, UnauthorizedFailure } from '@core/failure';
import type { UploadProgressEvent } from '@infrastructure/network/upload/upload-progress-event';

type Outcome = 'load' | 'error' | 'timeout';

/** A stand-in XHR the test scripts: which event fires, with which status and body. */
class FakeXhr {
  static outcome: Outcome = 'load';
  static status = 200;
  static body = '';
  static last: FakeXhr | null = null;
  status = 0;
  responseText = '';
  timeout = 0;
  opened: { method: string; url: string } | null = null;
  headers: Record<string, string> = {};
  upload: { onprogress?: (ev: ProgressEvent) => void } = {};
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  ontimeout: (() => void) | null = null;
  open(method: string, url: string): void {
    this.opened = { method, url };
  }
  setRequestHeader(name: string, value: string): void {
    this.headers[name] = value;
  }
  send(): void {
    FakeXhr.last = this;
    this.status = FakeXhr.outcome === 'load' ? FakeXhr.status : 0;
    this.responseText = FakeXhr.body;
    this.upload.onprogress?.({ loaded: 5, total: 10 } as ProgressEvent);
    if (FakeXhr.outcome === 'load') this.onload?.();
    else if (FakeXhr.outcome === 'error') this.onerror?.();
    else this.ontimeout?.();
  }
}

const key = keyFromHex('a'.repeat(64));
const options = {
  baseUrl: 'https://api.test',
  tokenProvider: () => Promise.resolve('tok'),
  localeProvider: () => Promise.resolve('tr'),
};

const respond = (status: number, body: unknown): void => {
  FakeXhr.outcome = 'load';
  FakeXhr.status = status;
  FakeXhr.body = typeof body === 'string' ? body : JSON.stringify(body);
};

describe('uploadMultipart outcomes', () => {
  const realXhr = global.XMLHttpRequest;
  beforeAll(() => {
    global.XMLHttpRequest = FakeXhr as unknown as typeof XMLHttpRequest;
  });
  afterAll(() => {
    global.XMLHttpRequest = realXhr;
  });
  beforeEach(() => {
    FakeXhr.last = null;
  });

  it('posts to the base URL joined with the path, carrying the token and language', async () => {
    respond(200, { data: {} });

    await uploadMultipart(options, key, 'upload', new FormData());

    expect(FakeXhr.last?.opened).toEqual({ method: 'POST', url: 'https://api.test/upload' });
    expect(FakeXhr.last?.headers['Authorization']).toBe('Bearer tok');
    expect(FakeXhr.last?.headers['Accept-Language']).toBe('tr');
    expect(FakeXhr.last?.headers['Content-Type']).toBeUndefined();
  });

  it('uses the caller timeout when one is given', async () => {
    respond(200, { data: {} });

    await uploadMultipart(options, key, '/upload', new FormData(), undefined, 99_000);

    expect(FakeXhr.last?.timeout).toBe(99_000);
  });

  it('reports progress while the file goes up', async () => {
    respond(200, { data: {} });
    const events: UploadProgressEvent[] = [];

    await uploadMultipart(options, key, '/upload', new FormData(), (event) => events.push(event));

    expect(events).toEqual([{ loaded: 5, total: 10 }]);
  });

  it('returns a plain JSON body that has no data wrapper as it is', async () => {
    respond(200, { url: 'https://img' });

    expect(await uploadMultipart(options, key, '/upload', new FormData())).toEqual({ ok: true, value: { url: 'https://img' } });
  });

  it('returns a non-JSON success body as text', async () => {
    respond(200, 'stored');

    expect(await uploadMultipart(options, key, '/upload', new FormData())).toEqual({ ok: true, value: 'stored' });
  });

  it('maps a 413 from the server to a failure carrying the server message', async () => {
    respond(413, { error: { code: 'validation', message: 'File too large' } });

    const result = await uploadMultipart(options, key, '/upload', new FormData());

    expect(result.ok).toBe(false);
    expect(!result.ok && result.failure.message).toBe('File too large');
  });

  it('reads an error body sealed in an envelope', async () => {
    respond(400, encryptEnvelope({ error: { code: 'validation', message: 'Bad image' } }, key));

    const result = await uploadMultipart(options, key, '/upload', new FormData());

    expect(!result.ok && result.failure.message).toBe('Bad image');
  });

  it('signs the user out on a 401', async () => {
    respond(401, { error: { code: 'unauthorized', message: 'expired' } });
    const onUnauthorized = jest.fn();

    const result = await uploadMultipart({ ...options, onUnauthorized }, key, '/upload', new FormData());

    expect(!result.ok && result.failure).toBeInstanceOf(UnauthorizedFailure);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('does not need an onUnauthorized hook on a 401', async () => {
    respond(401, {});

    const result = await uploadMultipart(options, key, '/upload', new FormData());

    expect(result.ok).toBe(false);
  });

  it('reports a dropped connection as a network failure', async () => {
    FakeXhr.outcome = 'error';
    FakeXhr.body = '';

    const result = await uploadMultipart(options, key, '/upload', new FormData());

    expect(!result.ok && result.failure).toBeInstanceOf(NetworkFailure);
  });

  it('reports a slow upload as a timeout, not a network error', async () => {
    FakeXhr.outcome = 'timeout';

    const result = await uploadMultipart(options, key, '/upload', new FormData());

    expect(!result.ok && result.failure).toBeInstanceOf(TimeoutFailure);
  });

  describe('with logging on', () => {
    let log: jest.SpyInstance;
    beforeEach(() => {
      log = jest.spyOn(console, 'log').mockImplementation(() => undefined);
    });
    afterEach(() => log.mockRestore());
    const logging = { ...options, enableLogging: true };

    it('logs the request and the answer', async () => {
      respond(200, { data: {} });
      await uploadMultipart(logging, key, '/upload', new FormData());
      expect(log).toHaveBeenCalledTimes(2);
    });

    it('logs an undecryptable reply', async () => {
      respond(200, encryptEnvelope({ data: {} }, keyFromHex('b'.repeat(64))));
      await uploadMultipart(logging, key, '/upload', new FormData());
      expect(log).toHaveBeenCalledTimes(3);
    });

    it('logs a connection error and a timeout', async () => {
      FakeXhr.outcome = 'error';
      await uploadMultipart(logging, key, '/upload', new FormData());
      FakeXhr.outcome = 'timeout';
      await uploadMultipart(logging, key, '/upload', new FormData());
      expect(log).toHaveBeenCalledTimes(4);
    });
  });
});
