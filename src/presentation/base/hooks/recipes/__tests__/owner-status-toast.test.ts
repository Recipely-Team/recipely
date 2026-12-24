import { OwnerStatus } from '@domain/recipes/publishing/owner-status';
import { ownerStatusToast } from '@presentation/base/hooks/recipes/owner-status-toast';
import { t } from '@presentation/i18n';

describe('ownerStatusToast', () => {
  it('names where the recipe landed, one line per status', () => {
    expect(ownerStatusToast[OwnerStatus.Private]()).toBe(t().publishing.toastPrivate);
    expect(ownerStatusToast[OwnerStatus.InReview]()).toBe(t().publishing.toastInReview);
    expect(ownerStatusToast[OwnerStatus.Published]()).toBe(t().publishing.toastPublished);
    expect(ownerStatusToast[OwnerStatus.Rejected]()).toBe(t().publishing.toastRejected);
  });

  it('gives a different line for every status', () => {
    const lines = Object.values(ownerStatusToast).map((line) => line());

    expect(new Set(lines).size).toBe(lines.length);
  });
});
