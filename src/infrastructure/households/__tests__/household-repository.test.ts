import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import type { HouseholdResponseDto } from '@infrastructure/households/dtos/household-response-dto';
import { HouseholdRepository } from '@infrastructure/households/household-repository';
import { withHttpVerbs } from '@infrastructure/network/http/__fixtures__/with-http-verbs';
import type { AxiosHttpClient } from '@infrastructure/network/http/axios-http-client';

const answer: HouseholdResponseDto = {
  household: {
    id: 'h1',
    members: [{ userId: 'u1', displayName: 'Cook', photoUrl: null }],
    maxMembers: 6,
    invite: { code: 'K7MP4QXR', expiresAt: '2027-01-04T10:00:00.000Z' },
  },
};

const setup = (response: unknown) => {
  const request = jest.fn(async () => response);
  return { repo: new HouseholdRepository(withHttpVerbs(request) as unknown as AxiosHttpClient), request };
};

describe('HouseholdRepository', () => {
  it('sends every change to its own route and reads the household it answers', async () => {
    const { repo, request } = setup(ok(answer));
    const results = [await repo.get(), await repo.start(), await repo.renewInvite(), await repo.join('K7MP4QXR'), await repo.leave(), await repo.removeMember('u/2')];
    expect(request.mock.calls.map(([config]: unknown[]) => config)).toEqual([
      expect.objectContaining({ method: 'GET', url: '/me/household' }),
      expect.objectContaining({ method: 'POST', url: '/me/household' }),
      expect.objectContaining({ method: 'POST', url: '/me/household/invite' }),
      expect.objectContaining({ method: 'POST', url: '/me/household/join', data: { code: 'K7MP4QXR' } }),
      expect.objectContaining({ method: 'DELETE', url: '/me/household' }),
      expect.objectContaining({ method: 'DELETE', url: '/me/household/members/u%2F2' }),
    ]);
    for (const result of results) {
      if (!result.ok || result.value === null) throw new Error('expected a household');
      expect(result.value.invite?.expiresAt.toISOString()).toBe('2027-01-04T10:00:00.000Z');
      expect(result.value.members[0]?.displayName).toBe('Cook');
    }
  });

  it('reads "in none" and an invite that expired', async () => {
    expect(await setup(ok({ household: null })).repo.get()).toEqual(ok(null));
    const expired = await setup(ok({ household: { ...answer.household, invite: null } })).repo.get();
    expect(expired.ok && expired.value?.invite).toBeNull();
  });

  it('previews who is behind a code, without their ids', async () => {
    const { repo, request } = setup(ok({ members: [{ displayName: 'Ada', photoUrl: null }] }));
    expect(await repo.previewInvite('K7 MP')).toEqual(ok([{ userId: '', displayName: 'Ada', photoUrl: null }]));
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ url: '/me/household/invites/K7%20MP' }));
  });

  it('reads the pulse and hands a failure through', async () => {
    expect(await setup(ok({ shopping: 'a', plan: 'b' })).repo.pulse()).toEqual(ok({ shopping: 'a', plan: 'b' }));
    const offline = fail(new NetworkFailure('offline'));
    expect(await setup(offline).repo.get()).toEqual(offline);
    expect(await setup(offline).repo.previewInvite('x')).toEqual(offline);
  });
});
