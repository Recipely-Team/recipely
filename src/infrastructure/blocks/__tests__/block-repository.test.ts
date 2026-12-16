import { ok } from '@core/result/result-helpers';
import { BlockRepository } from '@infrastructure/blocks/block-repository';
import type { BlockedPersonDto } from '@infrastructure/blocks/dtos/blocked-person-dto';
import { withHttpVerbs } from '@infrastructure/network/http/__fixtures__/with-http-verbs';
import type { AxiosHttpClient } from '@infrastructure/network/http/axios-http-client';

const dto: BlockedPersonDto = { id: 'u-1', displayName: 'Marco R.', photoUrl: null, blockedAt: '2026-12-16T10:00:00.000Z' };

const setup = (answer: unknown) => {
  const request = jest.fn(async () => answer);
  return { repo: new BlockRepository(withHttpVerbs(request) as unknown as AxiosHttpClient), request };
};

describe('BlockRepository', () => {
  it('asks for the requested page and reads the envelope', async () => {
    const { repo, request } = setup(ok({ items: [dto, { ...dto, id: '' }], total: 41, page: 2, pageSize: 20 }));
    const result = await repo.list(2, 20);
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ url: '/me/blocks', params: { page: 2, pageSize: 20 } }));
    if (!result.ok) throw new Error('expected a page');
    expect(result.value).toMatchObject({ total: 41, hasMore: true });
    expect(result.value.items.map((person) => person.displayName)).toEqual(['Marco R.']);
  });

  it('blocks with POST and unblocks with DELETE', async () => {
    const { repo, request } = setup(ok(undefined));
    await repo.block('u/1');
    await repo.unblock('u/1');
    expect(request).toHaveBeenNthCalledWith(1, expect.objectContaining({ method: 'POST', url: '/users/u%2F1/block' }));
    expect(request).toHaveBeenNthCalledWith(2, expect.objectContaining({ method: 'DELETE', url: '/users/u%2F1/block' }));
  });
});
