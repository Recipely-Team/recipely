import { NetworkFailure } from '@core/failure';
import { fail, ok } from '@core/result/result-helpers';
import { PickLaunchCampaignUseCase } from '@application/campaigns/pick-launch-campaign-use-case';
import { configureLaunchCampaignStore } from '@application/campaigns/launch-campaign-store';
import { RefreshLaunchCampaignsUseCase } from '@application/campaigns/refresh-launch-campaigns-use-case';
import { DismissLaunchCampaignUseCase } from '@application/campaigns/dismiss-launch-campaign-use-case';
import type { LaunchCampaignRepositoryInterface } from '@domain/campaigns/launch-campaign-repository-interface';

const repoWith = (over: Partial<LaunchCampaignRepositoryInterface>): LaunchCampaignRepositoryInterface => ({
  cached: async () => ok([]),
  refresh: async () => ok([]),
  seenIds: async () => ok(new Set<string>()),
  markSeen: async () => ok(undefined),
  ...over,
});

describe('PickLaunchCampaignUseCase: reads that fail', () => {
  it('answers the failure when the cached campaigns cannot be read', async () => {
    const pick = new PickLaunchCampaignUseCase(repoWith({ cached: async () => fail(new NetworkFailure('disk')) }));

    expect((await pick.execute()).ok).toBe(false);
  });

  it('answers the failure when the seen list cannot be read', async () => {
    const pick = new PickLaunchCampaignUseCase(repoWith({ seenIds: async () => fail(new NetworkFailure('disk')) }));

    expect((await pick.execute()).ok).toBe(false);
  });

  it('answers nothing to show when there are no campaigns', async () => {
    const result = await new PickLaunchCampaignUseCase(repoWith({})).execute();

    expect(result.ok && result.value).toBeNull();
  });
});

describe('launch campaign store: dismissing', () => {
  it('does nothing when no campaign is showing', async () => {
    const markSeen = jest.fn(async () => ok(undefined));
    const repo = repoWith({ markSeen });
    const store = configureLaunchCampaignStore({
      pickLaunchCampaign: new PickLaunchCampaignUseCase(repo),
      refreshLaunchCampaigns: new RefreshLaunchCampaignsUseCase(repo),
      dismissLaunchCampaign: new DismissLaunchCampaignUseCase(repo),
    });

    await store.getState().dismiss();

    expect(markSeen).not.toHaveBeenCalled();
  });
});
