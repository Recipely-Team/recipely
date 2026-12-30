/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@presentation/base/feedback/show-toast', () => ({
  showErrorToast: jest.fn(),
  showSuccessToast: jest.fn(),
  showWarningToast: jest.fn(),
}));

import { createStore } from 'zustand/vanilla';
import type { Failure } from '@shared-kernel/core';
import { NetworkFailure } from '@core/failure';
import { recipeEntityOf } from '@application/__fixtures__/recipe-entity-of';
import type { ApplicationStores } from '@application/di/application-stores';
import { StoreStatus } from '@application/store/store-status';
import { ModerationStatus } from '@domain/recipes/publishing/moderation-status';
import { OwnerStatus, type OwnerStatusType } from '@domain/recipes/publishing/owner-status';
import { showErrorToast, showSuccessToast, showWarningToast } from '@presentation/base/feedback/show-toast';
import { ownerStatusToast } from '@presentation/base/hooks/recipes/owner-status-toast';
import { usePublishRecipe } from '@presentation/base/hooks/recipes/use-publish-recipe';
import { renderHookIn } from '@presentation/base/test-support/render-hook';

/** The two wire fields each owner status is read from (`toOwnerStatus`). */
const WIRE_FIELDS: Record<OwnerStatusType, { isPublished: boolean; moderationStatus: string }> = {
  [OwnerStatus.Private]: { isPublished: false, moderationStatus: ModerationStatus.Unreviewed },
  [OwnerStatus.InReview]: { isPublished: true, moderationStatus: ModerationStatus.Pending },
  [OwnerStatus.Published]: { isPublished: true, moderationStatus: ModerationStatus.Approved },
  [OwnerStatus.Rejected]: { isPublished: false, moderationStatus: ModerationStatus.Rejected },
};

const mount = (outcome: Failure | null, landedAs: OwnerStatusType | 'not-loaded') => {
  const recipePublishingStore = createStore(() => ({ isBusy: false, publish: async () => outcome, unpublish: async () => outcome }));
  const recipe = landedAs === 'not-loaded' ? null : recipeEntityOf({ id: 'r1', ...WIRE_FIELDS[landedAs] });
  const recipeDetailStore = createStore(() => ({ byId: recipe === null ? {} : { r1: { status: StoreStatus.Loaded, recipe } } }));
  return renderHookIn(() => usePublishRecipe(), { recipePublishingStore, recipeDetailStore } as unknown as Partial<ApplicationStores>);
};

describe('usePublishRecipe', () => {
  beforeEach(() => jest.clearAllMocks());

  it('says where the recipe landed after a publish that went straight to the public', async () => {
    const hook = mount(null, OwnerStatus.Published);

    await hook.current.publish('r1');

    expect(showSuccessToast).toHaveBeenCalledWith(ownerStatusToast[OwnerStatus.Published]());
  });

  it('says it went to review after a publish that needs a moderator', async () => {
    const hook = mount(null, OwnerStatus.InReview);

    await hook.current.publish('r1');

    expect(showSuccessToast).toHaveBeenCalledWith(ownerStatusToast[OwnerStatus.InReview]());
  });

  it('tells the owner about a rejection as a caution, not as a success', async () => {
    const hook = mount(null, OwnerStatus.Rejected);

    await hook.current.publish('r1');

    expect(showWarningToast).toHaveBeenCalledWith(ownerStatusToast[OwnerStatus.Rejected]());
    expect(showSuccessToast).not.toHaveBeenCalled();
  });

  it('says the recipe is private again after an unpublish', async () => {
    const hook = mount(null, OwnerStatus.Private);

    await hook.current.unpublish('r1');

    expect(showSuccessToast).toHaveBeenCalledWith(ownerStatusToast[OwnerStatus.Private]());
  });

  it('shows the failure and no status toast when publishing is refused', async () => {
    const failure = new NetworkFailure('offline');
    const hook = mount(failure, OwnerStatus.Private);

    await hook.current.publish('r1');

    expect(showErrorToast).toHaveBeenCalledWith(failure);
    expect(showSuccessToast).not.toHaveBeenCalled();
  });

  it('shows the failure when an unpublish is refused', async () => {
    const failure = new NetworkFailure('offline');
    const hook = mount(failure, OwnerStatus.Published);

    await hook.current.unpublish('r1');

    expect(showErrorToast).toHaveBeenCalledWith(failure);
  });

  it('stays silent when the recipe is not in the detail cache to read the status from', async () => {
    const hook = mount(null, 'not-loaded');

    await hook.current.publish('r1');

    expect(showSuccessToast).not.toHaveBeenCalled();
    expect(showWarningToast).not.toHaveBeenCalled();
  });
});
