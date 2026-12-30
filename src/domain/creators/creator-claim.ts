import { fail, ok, type Result, ValueObject } from '@shared-kernel/core';
import { ValidationFailure } from '@core/failure';
import { DiagnosticMessage } from '@core/failure/diagnostic-message';
import { CreatorStatus } from '@domain/creators/creator-status';
import type { CreatorTag } from '@domain/creators/creator-tag';

interface CreatorClaimValue {
  readonly tag: CreatorTag;
  readonly status: CreatorStatus;
}

const CLAIM_STATUSES: ReadonlySet<string> = new Set([
  CreatorStatus.Pending,
  CreatorStatus.Approved,
  CreatorStatus.Rejected,
]);

const isClaimStatus = (raw: string): raw is CreatorStatus => CLAIM_STATUSES.has(raw);

/**
 * The signed-in user's own creator claim: which account, and where review
 * stands.
 *
 * @remarks
 * - **There is no `none` claim.** Status `none` is the absence of a claim, so
 *   the user holds `null` instead and `create` refuses `none`.
 */
export class CreatorClaim extends ValueObject<CreatorClaimValue> {
  private constructor(value: CreatorClaimValue) {
    super(value);
  }

  static create(tag: CreatorTag, status: string): Result<CreatorClaim, ValidationFailure> {
    if (!isClaimStatus(status)) {
      return fail(new ValidationFailure(DiagnosticMessage.creator.claimStatusInvalid(status)));
    }
    return ok(new CreatorClaim({ tag, status }));
  }

  get tag(): CreatorTag {
    return this.value.tag;
  }

  get status(): CreatorStatus {
    return this.value.status;
  }

  get isPending(): boolean {
    return this.value.status === CreatorStatus.Pending;
  }

  get isApproved(): boolean {
    return this.value.status === CreatorStatus.Approved;
  }

  get isRejected(): boolean {
    return this.value.status === CreatorStatus.Rejected;
  }

  /** The tag, while an admin has approved it — what the badge shows; `null` under review or refused. */
  get approvedTag(): CreatorTag | null {
    return this.isApproved ? this.value.tag : null;
  }

  override equals(other: ValueObject<CreatorClaimValue>): boolean {
    return this.value.status === other.value.status && this.value.tag.equals(other.value.tag);
  }
}
