import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { LAUNCH_CAMPAIGNS_SEEN_STORAGE_KEY, LAUNCH_CAMPAIGNS_STORAGE_KEY } from '@infrastructure/constants/storage';
import { LaunchCampaignRepository } from '@infrastructure/campaigns/launch-campaign-repository';
import type { AxiosHttpClient } from '@infrastructure/network/http/axios-http-client';
import type { KeyValueStoreInterface } from '@domain/storage/key-value-store-interface';

const CAMPAIGN = {
  id: 'ramadan', variant: 'splash', art: 'crescent', colorStart: '#0B1437', colorEnd: '#3730A3', imageUrl: null, title: 'Ramazan',
  body: 'İftar', ctaLabel: 'Tarifler', ctaLink: '/recipes', startsAt: '2027-02-08T00:00:00.000Z', endsAt: '2027-03-10T00:00:00.000Z', priority: 1,
};

const kvOf = (seed: Record<string, string> = {}, over: Partial<KeyValueStoreInterface> = {}): KeyValueStoreInterface & { data: Map<string, string> } => {
  const data = new Map(Object.entries(seed));
  return {
    data,
    getItem: async (key) => ok(data.get(key) ?? null),
    setItem: async (key, value) => { data.set(key, value); return ok(undefined); },
    removeItem: async (key) => { data.delete(key); return ok(undefined); },
    ...over,
  };
};

const repoOf = (kv: KeyValueStoreInterface, answer: unknown = ok({ campaigns: [CAMPAIGN] })) => {
  const prefetch = jest.fn();
  const http = { get: jest.fn(async () => answer) } as unknown as AxiosHttpClient;
  return { repo: new LaunchCampaignRepository(http, kv, { platform: 'ios', region: null }, prefetch), prefetch };
};

describe('LaunchCampaignRepository edges', () => {
  it('answers the storage failure when the cache cannot be read', async () => {
    const kv = kvOf({}, { getItem: async () => fail(new NetworkFailure('disk')) });

    expect((await repoOf(kv).repo.cached()).ok).toBe(false);
  });

  it('reads an empty cache as no campaigns', async () => {
    expect(await repoOf(kvOf()).repo.cached()).toEqual({ ok: true, value: [] });
  });

  it('reads a cache that is a number, not an object, as no campaigns', async () => {
    const kv = kvOf({ [LAUNCH_CAMPAIGNS_STORAGE_KEY]: '42' });

    expect(await repoOf(kv).repo.cached()).toEqual({ ok: true, value: [] });
  });

  it('reads a cached object that carries no campaign list as no campaigns', async () => {
    const kv = kvOf({ [LAUNCH_CAMPAIGNS_STORAGE_KEY]: '{"unexpected":true}' });

    expect(await repoOf(kv).repo.cached()).toEqual({ ok: true, value: [] });
  });

  it('keeps nothing and prefetches nothing when the answer cannot be read', async () => {
    const kv = kvOf();
    const { repo, prefetch } = repoOf(kv, ok('not an object'));

    const result = await repo.refresh();

    expect(result.ok).toBe(false);
    expect(kv.data.size).toBe(0);
    expect(prefetch).not.toHaveBeenCalled();
  });

  it('prefetches no image when no campaign has one', async () => {
    const { repo, prefetch } = repoOf(kvOf());

    const result = await repo.refresh();

    expect(result.ok && result.value).toHaveLength(1);
    expect(prefetch).not.toHaveBeenCalled();
  });

  it('answers the storage failure when the seen list cannot be read', async () => {
    const kv = kvOf({}, { getItem: async () => fail(new NetworkFailure('disk')) });

    expect((await repoOf(kv).repo.seenIds()).ok).toBe(false);
  });

  it('reads a seen list that is not a list as nothing seen', async () => {
    const kv = kvOf({ [LAUNCH_CAMPAIGNS_SEEN_STORAGE_KEY]: '{"a":1}' });

    expect(await repoOf(kv).repo.seenIds()).toEqual({ ok: true, value: new Set() });
  });

  it('drops entries of the seen list that are not ids', async () => {
    const kv = kvOf({ [LAUNCH_CAMPAIGNS_SEEN_STORAGE_KEY]: '["a",5,null,"b"]' });

    expect(await repoOf(kv).repo.seenIds()).toEqual({ ok: true, value: new Set(['a', 'b']) });
  });

  it('starts a fresh seen list when the old one cannot be read, instead of losing the new id', async () => {
    const kv = kvOf({}, { getItem: async () => fail(new NetworkFailure('disk')) });

    const result = await repoOf(kv).repo.markSeen('ramadan');

    expect(result.ok).toBe(true);
    expect(kv.data.get(LAUNCH_CAMPAIGNS_SEEN_STORAGE_KEY)).toBe('["ramadan"]');
  });

  it('keeps only the newest 50 seen ids', async () => {
    const ids = Array.from({ length: 50 }, (_, i) => `c${i}`);
    const kv = kvOf({ [LAUNCH_CAMPAIGNS_SEEN_STORAGE_KEY]: JSON.stringify(ids) });

    await repoOf(kv).repo.markSeen('new');

    const kept = JSON.parse(kv.data.get(LAUNCH_CAMPAIGNS_SEEN_STORAGE_KEY) ?? '[]') as string[];
    expect(kept).toHaveLength(50);
    expect(kept[0]).toBe('c1');
    expect(kept.at(-1)).toBe('new');
  });
});
