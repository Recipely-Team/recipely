import { NetworkFailure } from '@core/failure';
import { ok } from '@core/result/result-helpers';
import type { Result } from '@core/result/result';
import { DmKeywords } from '@domain/instagram/dm/dm-keywords';
import { DmRuleDraft } from '@domain/instagram/dm/dm-rule-draft';
import { InstagramRepository } from '@infrastructure/instagram/instagram-repository';
import { failingHttp } from '@infrastructure/network/http/__fixtures__/failing-http';
import { withHttpVerbs } from '@infrastructure/network/http/__fixtures__/with-http-verbs';

const draft = (): DmRuleDraft => {
  const result = DmRuleDraft.validate({ mediaId: 'm1', keywords: DmKeywords.of(['tarif']), recipeId: 'r1', dmText: 'Merhaba {link}', publicReplyText: null });
  if (!result.ok) throw new Error('draft');
  return result.value;
};

describe('InstagramRepository when the request fails', () => {
  it.each([
    ['getConnection', (r: InstagramRepository) => r.getConnection()],
    ['startLogin', (r: InstagramRepository) => r.startLogin('recipely://back')],
    ['finalize', (r: InstagramRepository) => r.finalize('code')],
    ['disconnect', (r: InstagramRepository) => r.disconnect()],
    ['listMedia', (r: InstagramRepository) => r.listMedia(1, 20)],
    ['listRules', (r: InstagramRepository) => r.listRules(1, 20)],
    ['getRule', (r: InstagramRepository) => r.getRule('rule-1')],
    ['createRule', (r: InstagramRepository) => r.createRule(draft())],
    ['updateRule', (r: InstagramRepository) => r.updateRule('rule-1', { enabled: false })],
    ['deleteRule', (r: InstagramRepository) => r.deleteRule('rule-1')],
    ['listSends', (r: InstagramRepository) => r.listSends('rule-1', 1, 20)],
    ['getStats', (r: InstagramRepository) => r.getStats(7 as never)],
    ['recordDmOpen', (r: InstagramRepository) => r.recordDmOpen('send-1')],
    ['recordDmSave', (r: InstagramRepository) => r.recordDmSave('send-1', 'r1')],
  ])('%s hands the failure to the caller', async (_name, call) => {
    const result = await call(new InstagramRepository(failingHttp()));

    expect(!result.ok && result.failure).toBeInstanceOf(NetworkFailure);
  });
});

describe('InstagramRepository successful writes', () => {
  const answering = (answer: Result<unknown, unknown>) => {
    const calls: { method?: string; url?: string }[] = [];
    const http = withHttpVerbs((config: { method?: string; url?: string }) => { calls.push(config); return Promise.resolve(answer); });
    return { repo: new InstagramRepository(http), calls };
  };

  it('disconnects the account', async () => {
    const { repo, calls } = answering(ok(undefined));

    expect((await repo.disconnect()).ok).toBe(true);
    expect(calls[0]?.method).toBe('DELETE');
  });

  it('deletes a rule and records DM opens and saves', async () => {
    const { repo } = answering(ok(undefined));

    expect((await repo.deleteRule('rule-1')).ok).toBe(true);
    expect((await repo.recordDmOpen('s1')).ok).toBe(true);
    expect((await repo.recordDmSave('s1', 'r1')).ok).toBe(true);
  });

  it('answers the url to continue the login in the browser', async () => {
    const { repo } = answering(ok({ url: 'https://instagram.com/oauth' }));

    expect(await repo.startLogin('recipely://back')).toEqual({ ok: true, value: 'https://instagram.com/oauth' });
  });
});
