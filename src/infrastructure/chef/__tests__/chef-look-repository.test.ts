import { NetworkFailure } from '@core/failure';
import { ok } from '@core/result/result-helpers';
import { ChefLookRepository } from '@infrastructure/chef/chef-look-repository';
import { failingHttp } from '@infrastructure/network/http/__fixtures__/failing-http';
import { withHttpVerbs } from '@infrastructure/network/http/__fixtures__/with-http-verbs';

const LOOK = { aura: 'none', hat: 'none', top: 'none', apron: 'none', accessory: 'none' };

describe('ChefLookRepository', () => {
  it('loads the look and whether the user may wear premium items', async () => {
    const http = withHttpVerbs(() => Promise.resolve(ok({ look: LOOK, isPremium: true })));

    const result = await new ChefLookRepository(http).load();

    expect(result.ok && result.value.isPremium).toBe(true);
  });

  it('saves the look with PUT and answers the stored one', async () => {
    const calls: { method?: string; data?: unknown }[] = [];
    const http = withHttpVerbs((config: { method?: string; data?: unknown }) => { calls.push(config); return Promise.resolve(ok({ look: LOOK, isPremium: false })); });

    const result = await new ChefLookRepository(http).save(LOOK as never);

    expect(calls[0]).toMatchObject({ method: 'PUT', data: LOOK });
    expect(result.ok && result.value.isPremium).toBe(false);
  });

  it('hands the failure to the caller', async () => {
    const repo = new ChefLookRepository(failingHttp());

    expect((await repo.load()).ok).toBe(false);
    const saved = await repo.save(LOOK as never);
    expect(!saved.ok && saved.failure).toBeInstanceOf(NetworkFailure);
  });
});
