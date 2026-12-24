import { AI_REQUEST_TIMEOUT_MS } from '@infrastructure/constants/api/api-timeouts';
import { ApiLimits } from '@infrastructure/constants/api/api-limits';
import { AssistantMessenger } from '@infrastructure/assistant/message/assistant-messenger';
import { NetworkFailure } from '@core/failure';
import type { AxiosHttpClient } from '@infrastructure/network/http/axios-http-client';

/**
 * The text path is a MODEL call, not a lookup.
 *
 * Reported from the web shell: the request was cancelled at ten seconds and
 * the screen said "that did not go through" — for a question the assistant was
 * still working on. The default timeout is for endpoints that answer from a
 * database; the repository already keeps the longer one that AI calls are
 * allowed, and this had never asked for it.
 */
describe('AssistantMessenger', () => {
  const calls: { url: string; data?: unknown; config: unknown }[] = [];
  const http = {
    post: async (url: string, data?: unknown, config?: unknown) => {
      calls.push({ url, data, config });
      return { ok: true as const, value: { reply: 'tamam' } };
    },
  } as unknown as AxiosHttpClient;

  beforeEach(() => {
    calls.length = 0;
  });

  it('allows the model the time an AI request is allowed', async () => {
    await new AssistantMessenger(http).ask('baklava tarifi bul', 'tr');

    expect(calls[0]?.config).toMatchObject({ timeout: AI_REQUEST_TIMEOUT_MS });
  });

  it('asks for appreciably longer than a plain lookup', () => {
    expect(AI_REQUEST_TIMEOUT_MS).toBeGreaterThan(30_000);
  });

  /**
   * The backend refuses a screen line over its own cap, and typing from the
   * recipe feed was refused every time: the line names the eight rows the user
   * can see, and eight real names measure around 365 characters against a cap
   * that was 200. Nothing failed loudly — the request was rejected before the
   * model saw it and the user was told it had not arrived.
   *
   * Clamped rather than trusted, because the line names recipes and recipe
   * names are written by users: nothing about its length is this app's to
   * promise.
   */
  it('never sends a screen line longer than the backend accepts', async () => {
    const tooLong = 'x'.repeat(ApiLimits.assistantScreenContext * 2);

    await new AssistantMessenger(http).ask('bunu oku', 'tr', tooLong);

    const sent = (calls[0]?.data as { screenContext?: string }).screenContext;
    expect(sent).toHaveLength(ApiLimits.assistantScreenContext);
  });

  it('sends an ordinary feed line through untouched', async () => {
    const line = 'screen=/recipes; recipes=1) Mercimek Çorbası 2) Karnıyarık';

    await new AssistantMessenger(http).ask('bunu oku', 'tr', line);

    expect((calls[0]?.data as { screenContext?: string }).screenContext).toBe(line);
  });

  describe('the reply', () => {
    const answering = (value: unknown) =>
      new AssistantMessenger({ post: async () => ({ ok: true as const, value }) } as unknown as AxiosHttpClient);

    it('hands the failure to the caller so the screen can offer a retry', async () => {
      const offline = new AssistantMessenger({ post: async () => ({ ok: false as const, failure: new NetworkFailure('offline') }) } as unknown as AxiosHttpClient);

      const result = await offline.ask('merhaba', 'tr');

      expect(!result.ok && result.failure).toBeInstanceOf(NetworkFailure);
    });

    it('reads a missing reply as empty text', async () => {
      const result = await answering({}).ask('merhaba', 'tr');

      expect(result.ok && result.value).toEqual({ reply: '' });
    });

    it('carries an action with its argument', async () => {
      const result = await answering({ reply: 'açıyorum', action: { name: 'search', arg: 'mercimek çorbası' } }).ask('ara', 'tr');

      expect(result.ok && result.value).toEqual({ reply: 'açıyorum', action: { name: 'search', arg: 'mercimek çorbası' } });
    });

    it.each([[undefined], [''], [null]])('carries an action without an argument when the server sent %p', async (arg) => {
      const result = await answering({ reply: 'tamam', action: { name: 'go_back', arg } }).ask('geri', 'tr');

      expect(result.ok && result.value.action).toEqual({ name: 'go_back' });
    });

    it('ignores an action with no name', async () => {
      const result = await answering({ reply: 'tamam', action: { name: '' } }).ask('x', 'tr');

      expect(result.ok && result.value).toEqual({ reply: 'tamam' });
    });
  });
});
